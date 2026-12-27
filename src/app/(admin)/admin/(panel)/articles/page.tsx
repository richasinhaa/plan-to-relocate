import Link from "next/link";
import { Dropdown } from "@/components/dropdown";
import type { ContentStatus, Pillar } from "@prisma/client";
import { AdminPage, LinkButton, ResultCount, StatusPill, Table } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { PILLARS, pillarInfo } from "@/lib/site";
import { formatDate } from "@/lib/format";

const STATUSES: ContentStatus[] = ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "PUBLISHED", "NEEDS_REVIEW", "ARCHIVED"];

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ status?: string; pillar?: string; q?: string; sort?: string }> }) {
  const { status, pillar, q, sort } = await searchParams;
  const validStatus = status && STATUSES.includes(status as ContentStatus) ? (status as ContentStatus) : null;
  const validPillar = pillar && PILLARS.some((p) => p.pillar === pillar) ? (pillar as Pillar) : null;
  const where = {
    ...(validStatus ? { status: validStatus } : { status: { not: "ARCHIVED" as const } }),
    ...(validPillar ? { pillar: validPillar } : {}),
    ...(q ? { title: { contains: q, mode: "insensitive" as const } } : {}),
  };
  const [matched, everything] = await Promise.all([prisma.article.count({ where }), prisma.article.count({ where: { status: { not: "ARCHIVED" } } })]);
  const articles = await prisma.article.findMany({
    where,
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
    <AdminPage title="Articles" actions={<div className="flex gap-2"><LinkButton href="/admin/articles/queue/" variant="secondary">Publish queue</LinkButton><LinkButton href="/admin/articles/new/">New article</LinkButton></div>}>
      <form className="mb-4 grid grid-cols-2 gap-2 text-sm sm:flex sm:flex-wrap">
        <input name="q" defaultValue={q} placeholder="Search titles" className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2" />
        <Dropdown name="status" ariaLabel="Status" defaultValue={status ?? ""} options={[{ value: "", label: "All (excl. archived)" }, ...STATUSES.map((s) => ({ value: s, label: s.replace("_", " ").toLowerCase() }))]} className="rounded-lg px-3 py-2.5 sm:py-2" />
        <Dropdown name="pillar" ariaLabel="Section" defaultValue={pillar ?? ""} options={[{ value: "", label: "All sections" }, ...PILLARS.map((p) => ({ value: p.pillar, label: p.title }))]} className="rounded-lg px-3 py-2.5 sm:py-2" />
        <Dropdown name="sort" ariaLabel="Sort" defaultValue={sort ?? ""} options={[{ value: "", label: "Recently updated" }, { value: "views", label: "Most viewed (30 days)" }]} className="rounded-lg px-3 py-2.5 sm:py-2" />
        <button className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-medium sm:py-2">Filter</button>
      </form>
      <ResultCount
        shown={matched}
        total={everything}
        noun={["article", "articles"]}
        shownLimit={200}
        filters={[
          validStatus && validStatus.replace("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()),
          validPillar && pillarInfo(validPillar).title,
          q && `matching “${q}”`,
        ]}
      />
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
      {articles.length === 0 && <p className="mt-4 text-sm text-slate-500">{q || validStatus || validPillar ? "No articles match these filters." : "No articles yet."}</p>}
    </AdminPage>
  );
}
