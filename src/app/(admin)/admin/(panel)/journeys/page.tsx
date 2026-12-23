import Link from "next/link";
import { AdminPage, Panel, StatusPill } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { CLUSTERS, MIN_ARTICLES_FOR_CLUSTER } from "@/lib/clusters";
import { JOURNEY_GROUPS, JOURNEY_KINDS } from "@/lib/journey-label";
import { PILLARS } from "@/lib/site";
import roadmap from "@/content/roadmap.json";

const ROADMAP = new Map((roadmap as { pillar: string; slug: string; title: string }[]).map((r) => [`${PILLARS.find((p) => p.pillar === r.pillar)?.slug}/${r.slug}`, r.title]));

/** Journey coverage: what is live, what is waiting as a draft, and which drafts hold a journey back. */
export default async function JourneysAdmin() {
  const all = [...new Set(CLUSTERS.flatMap((c) => c.stages.flatMap((s) => s.articles)))];
  const rows = await prisma.article.findMany({
    where: { OR: all.map((r) => ({ pillar: PILLARS.find((p) => p.slug === r.split("/")[0])!.pillar, slug: r.split("/")[1] })) },
    select: { id: true, slug: true, pillar: true, title: true, status: true },
  });
  const byRef = new Map(rows.map((r) => [`${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`, r]));

  const journeys = CLUSTERS.map((c) => {
    const stages = c.stages.map((s) => ({ name: s.name, items: s.articles.map((ref) => ({ ref, row: byRef.get(ref) })) }));
    const items = stages.flatMap((s) => s.items);
    const live = items.filter((i) => i.row?.status === "PUBLISHED").length;
    const waiting = items.filter((i) => i.row && i.row.status !== "PUBLISHED" && i.row.status !== "ARCHIVED");
    const missing = items.filter((i) => !i.row);
    const emptySteps = stages.filter((s) => !s.items.some((i) => i.row?.status === "PUBLISHED")).length;
    return { c, stages, total: items.length, live, waiting, missing, emptySteps, isLive: live >= MIN_ARTICLES_FOR_CLUSTER };
  });
  const toPublish = journeys.reduce((n, j) => n + j.waiting.length, 0);

  return (
    <AdminPage
      title="Journeys"
      intro={
        <>
          Country journeys all use the same 7 stages; general guides (useful wherever you move) fill each stage too, and are not counted here. A journey goes
          live with {MIN_ARTICLES_FOR_CLUSTER} of its own published guides. Every article must also sit in its section&apos;s topic series: the content check enforces both. {toPublish > 0 ? `${toPublish} drafts would fill in journeys if published.` : "Every guide in every journey is published."}
        </>
      }
    >
      {JOURNEY_KINDS.map((kind) => (
        <div key={kind} className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{JOURNEY_GROUPS[kind]}</h2>
          <div className="space-y-4">
            {journeys
              .filter((j) => j.c.kind === kind)
              .map((j) => (
                <Panel key={j.c.slug}>
                  <details>
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 [&::-webkit-details-marker]:hidden">
                      <span className="font-semibold text-navy-900">{j.c.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${j.isLive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{j.isLive ? "Live" : "Not live yet"}</span>
                      <span className="text-sm text-slate-600">
                        {j.live} of {j.total} published
                        {j.waiting.length > 0 && ` · ${j.waiting.length} to publish`}
                        {j.emptySteps > 0 && ` · ${j.emptySteps} stage${j.emptySteps === 1 ? "" : "s"} without a ${j.c.kind === "destination" ? "country" : ""} guide yet`.replace("a  guide", "a guide")}
                        {j.missing.length > 0 && ` · ${j.missing.length} being written`}
                      </span>
                      {j.isLive && (
                        <Link href={`/guides/${j.c.slug}/`} target="_blank" className="ml-auto text-sm font-medium text-navy-700 hover:underline">
                          View
                        </Link>
                      )}
                    </summary>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round((j.live / Math.max(1, j.total)) * 100)}%` }} />
                    </div>
                    <ol className="mt-4 space-y-4">
                      {j.stages.map((s, si) => (
                        <li key={s.name}>
                          <div className="text-sm font-semibold text-navy-900">
                            Step {si + 1}: {s.name}
                          </div>
                          <ul className="mt-1.5 space-y-1.5">
                            {s.items.map(({ ref, row }) => (
                              <li key={ref} className="flex flex-wrap items-center gap-2 text-sm">
                                {row ? <StatusPill status={row.status} /> : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">being written</span>}
                                {row ? (
                                  <Link href={`/admin/articles/${row.id}/`} className="min-w-0 flex-1 text-navy-800 hover:underline">
                                    {row.title}
                                  </Link>
                                ) : (
                                  <span className="min-w-0 flex-1 text-slate-500">{ROADMAP.get(ref) ?? ref}</span>
                                )}
                                {row && row.status !== "PUBLISHED" && <CopyButton text={row.title} />}
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>
                  </details>
                </Panel>
              ))}
          </div>
        </div>
      ))}
    </AdminPage>
  );
}
