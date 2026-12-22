import Link from "next/link";
import type { ContentStatus, Pillar } from "@prisma/client";
import { AdminPage, LinkButton, StatusPill, Table } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { PILLARS, pillarInfo } from "@/lib/site";
import { formatDate } from "@/lib/format";

const STATUSES: ContentStatus[] = ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "PUBLISHED", "NEEDS_REVIEW", "ARCHIVED"];

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ status?: string; pillar?: string; q?: string; sort?: string }> }) {
  const { status, pillar, q, sort } = await searchParams;
  const articles = await prisma.article.findMany({
    where: {
      ...(status && STATUSES.includes(status as ContentStatus) ? { status: status as ContentStatus } : { status: { not: "ARCHIVED" } }),
      ...(pillar && PILLARS.some((p) => p.pillar === pillar) ? { pillar: pillar as Pillar } : {}),
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    },
    include: { author: { select: { name: true } }, keyword: { select: { keyword: true } } },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });
  // Views come from the daily totals counted on live guides (bots and signed-in team excluded).
  const ids = articles.map((a) => a.id);
  const today = new Date(new Date().toISOString().slice(0, 10));
  const since30 = new Date(today.getTime() - 29 * 86_400_000);
  const [allTime, last30] = await Promise.all([
    prisma.articleDailyStat.groupBy({ by: ["articleId"], where: { articleId: { in: ids } }, _sum: { views: true, reads: true } }),
    prisma.articleDailyStat.groupBy({ by: ["articleId"], where: { articleId: { in: ids }, day: { gte: since30 } }, _sum: { views: true } }),
  ]);
  const total = new Map(allTime.map((r) => [r.articleId, { views: r._sum.views ?? 0, reads: r._sum.reads ?? 0 }]));
  const recent = new Map(last30.map((r) => [r.articleId, r._sum.views ?? 0]));
  if (sort === "views") articles.sort((x, y) => (recent.get(y.id) ?? 0) - (recent.get(x.id) ?? 0) || (total.get(y.id)?.views ?? 0) - (total.get(x.id)?.views ?? 0));
  return (
    <AdminPage title="Articles" actions={<LinkButton href="/admin/articles/new/">New article</LinkButton>}>
      <form className="mb-4 grid grid-cols-2 gap-2 text-sm sm:flex sm:flex-wrap">
        <input name="q" defaultValue={q} placeholder="Search titles" className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2" />
        <select name="status" defaultValue={status ?? ""} className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2">
          <option value="">All (excl. archived)</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
        </select>
        <select name="pillar" defaultValue={pillar ?? ""} className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2">
          <option value="">All sections</option>
          {PILLARS.map((p) => <option key={p.pillar} value={p.pillar}>{p.title}</option>)}
        </select>
        <select name="sort" defaultValue={sort ?? ""} className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2">
          <option value="">Recently updated</option>
          <option value="views">Most viewed (30 days)</option>
        </select>
        <button className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-medium sm:py-2">Filter</button>
      </form>
      <Table head={["Title", "Section", "Keyword", "Author", "Status", "Views", "Updated"]}>
        {articles.map((a) => (
          <tr key={a.id}>
            <td className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/admin/articles/${a.id}/`} className="font-medium hover:underline">{a.title}</Link>
                <CopyButton text={a.title} iconOnly />
              </div>
            </td>
            <td className="px-4 py-3 text-slate-600">{pillarInfo(a.pillar).short}</td>
            <td className="px-4 py-3 text-slate-600">{a.keyword?.keyword ?? <span className="text-red-600">none</span>}</td>
            <td className="px-4 py-3 text-slate-600">{a.author?.name ?? "–"}</td>
            <td className="px-4 py-3"><StatusPill status={a.status} /></td>
            <td className="px-4 py-3 tabular-nums">
              {a.status === "PUBLISHED" ? (
                <Link href={`/${pillarInfo(a.pillar).slug}/${a.slug}/`} className="hover:underline" title="Open the live guide to see full statistics">
                  <span className="font-semibold text-navy-900">{(recent.get(a.id) ?? 0).toLocaleString("en-US")}</span>
                  <span className="text-slate-500"> in 30 days</span>
                  <div className="text-xs text-slate-500">
                    {(total.get(a.id)?.views ?? 0).toLocaleString("en-US")} all time
                    {total.get(a.id)?.views ? ` · ${Math.round(((total.get(a.id)?.reads ?? 0) / (total.get(a.id)?.views ?? 1)) * 100)}% read to the end` : ""}
                  </div>
                </Link>
              ) : (
                <span className="text-slate-400">not live</span>
              )}
            </td>
            <td className="px-4 py-3 text-slate-500">{formatDate(a.updatedAt)}</td>
          </tr>
        ))}
      </Table>
      {articles.length === 0 && <p className="mt-4 text-sm text-slate-500">No articles yet.</p>}
    </AdminPage>
  );
}
