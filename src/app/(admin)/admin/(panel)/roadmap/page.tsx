import Link from "next/link";
import { AdminPage, Button, Flash, StatusPill, Table } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { can, currentUser } from "@/lib/auth";
import { articlePath, ROADMAP, WAVES } from "@/lib/roadmap";
import { pillarInfo } from "@/lib/site";
import { CLUSTERS, clusterRefs } from "@/lib/clusters";
import { createWaveDrafts } from "./actions";

export default async function RoadmapPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const me = (await currentUser())!;
  const articles = await prisma.article.findMany({
    where: { OR: ROADMAP.map((i) => ({ pillar: i.pillar, slug: i.slug })) },
    select: { id: true, pillar: true, slug: true, status: true },
  });
  const find = (pillar: string, slug: string) => articles.find((a) => a.pillar === pillar && a.slug === slug);
  const published = articles.filter((a) => a.status === "PUBLISHED").length;
  const seriesOf = (pillar: string, slug: string) =>
    CLUSTERS.filter((c) => clusterRefs(c).includes(`${pillarInfo(pillar as never).slug}/${slug}`)).map((c) => c.name).join(", ") || "None yet";
  return (
    <AdminPage
      title="Content roadmap"
      intro={`${ROADMAP.length} planned articles, grouped into guide series. ${articles.length} started, ${published} published. Each has one primary keyword (no two pages share one); search volume still needs checking in Google Keyword Planner.`}
    >
      <Flash message={ok} />
      <div className="space-y-10">
        {WAVES.map((w) => {
          const items = ROADMAP.filter((i) => i.wave === w.wave);
          const missing = items.filter((i) => !find(i.pillar, i.slug)).length;
          return (
            <section key={w.wave}>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{w.title}</h2>
                  <p className="text-sm text-slate-600">{w.detail}</p>
                </div>
                {can.publish(me.role) && missing > 0 && (
                  <form action={createWaveDrafts}>
                    <input type="hidden" name="wave" value={w.wave} />
                    <Button variant="secondary">Create {missing} draft brief{missing === 1 ? "" : "s"}</Button>
                  </form>
                )}
              </div>
              <Table head={["#", "Article", "Section", "Primary keyword", "Series", "Market", "Status"]}>
                {items.map((i) => {
                  const a = find(i.pillar, i.slug);
                  return (
                    <tr key={i.n}>
                      <td className="px-4 py-3 text-slate-500">{i.n}</td>
                      <td className="px-4 py-3">
                        {a ? <Link href={`/admin/articles/${a.id}/`} className="font-medium hover:underline">{i.title}</Link> : <span className="font-medium">{i.title}</span>}
                        <div className="font-mono text-xs text-slate-500">{articlePath(i)}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{pillarInfo(i.pillar).short}</td>
                      <td className="px-4 py-3 text-slate-600">{i.keyword}</td>
                      <td className="px-4 py-3 text-slate-600">{seriesOf(i.pillar, i.slug)}</td>
                      <td className="px-4 py-3 text-slate-600">{i.market}</td>
                      <td className="px-4 py-3">{a ? <StatusPill status={a.status} /> : <span className="text-xs text-slate-400">not started</span>}</td>
                    </tr>
                  );
                })}
              </Table>
            </section>
          );
        })}
      </div>
    </AdminPage>
  );
}
