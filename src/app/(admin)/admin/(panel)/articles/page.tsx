import Link from "next/link";
import { Dropdown } from "@/components/dropdown";
import type { ContentStatus, Pillar } from "@prisma/client";
import { AdminPage, LinkButton, ResultCount, StatusPill, Table } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { PILLARS, pillarInfo } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { LocalTime } from "@/components/admin/local-time";

const SORTS = [
  { key: "title", label: "Title", first: "asc" },
  { key: "section", label: "Section", first: "asc" },
  { key: "keyword", label: "Keyword", first: "asc" },
  { key: "author", label: "Author", first: "asc" },
  { key: "status", label: "Status", first: "asc" },
  { key: "views", label: "Views", first: "desc" },
  { key: "updated", label: "Updated", first: "desc" },
] as const satisfies { key: string; label: string; first: "asc" | "desc" }[];
type SortKey = (typeof SORTS)[number]["key"];
// Sorting covers every matching article, then the first 200 are shown.
const LIMIT = 2000;

const STATUSES: ContentStatus[] = ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "PUBLISHED", "NEEDS_REVIEW", "ARCHIVED"];

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ status?: string; pillar?: string; q?: string; sort?: string; dir?: string; type?: string }> }) {
  const { status, pillar, q, sort: sortParam, dir: dirParam, type } = await searchParams;
  // Type: news stories or evergreen guides.
  const validType = type === "news" || type === "guides" ? type : null;
  const sort: SortKey = SORTS.some((c) => c.key === sortParam) ? (sortParam as SortKey) : "updated";
  // Text columns start A to Z; numbers and dates start with the highest or newest.
  const dir: "asc" | "desc" = dirParam === "asc" || dirParam === "desc" ? dirParam : SORTS.find((c) => c.key === sort)!.first;
  const validStatus = status && STATUSES.includes(status as ContentStatus) ? (status as ContentStatus) : null;
  const scheduledOnly = status === "SCHEDULED";
  const validPillar = pillar && PILLARS.some((p) => p.pillar === pillar) ? (pillar as Pillar) : null;
  const where = {
    ...(validStatus ? { status: validStatus } : { status: { not: "ARCHIVED" as const } }),
    ...(scheduledOnly ? { scheduledAt: { not: null }, status: { notIn: ["PUBLISHED" as const, "ARCHIVED" as const] } } : {}),
    ...(validPillar ? { pillar: validPillar } : {}),
    ...(validType ? { isNews: validType === "news" } : {}),
    ...(q ? { title: { contains: q, mode: "insensitive" as const } } : {}),
  };
  const [matched, everything] = await Promise.all([prisma.article.count({ where }), prisma.article.count({ where: { status: { not: "ARCHIVED" } } })]);
  const articles = await prisma.article.findMany({
    where,
    include: { author: { select: { name: true } }, keyword: { select: { keyword: true } } },
    orderBy: { updatedAt: "desc" },
    take: LIMIT,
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
  const text = (v: string | null | undefined) => (v ?? "").toLocaleLowerCase("en-US");
  const value: Record<SortKey, (a: (typeof articles)[number]) => string | number> = {
    title: (a) => text(a.title),
    section: (a) => text(pillarInfo(a.pillar).short),
    keyword: (a) => text(a.keyword?.keyword),
    author: (a) => text(a.author?.name),
    status: (a) => STATUSES.indexOf(a.status),
    views: (a) => (a.status === "PUBLISHED" ? (recent.get(a.id) ?? 0) * 1e9 + (total.get(a.id)?.views ?? 0) : -1),
    updated: (a) => a.updatedAt.getTime(),
  };
  const sign = dir === "asc" ? 1 : -1;
  articles.sort((x, y) => {
    const [a, b] = [value[sort](x), value[sort](y)];
    // Empty text (no keyword or author) always goes last.
    if (a === "" || b === "") return a === b ? 0 : a === "" ? 1 : -1;
    const c = typeof a === "number" ? a - (b as number) : a.localeCompare(b as string, "en-US", { numeric: true });
    return c * sign || y.updatedAt.getTime() - x.updatedAt.getTime();
  });
  const shown = articles.slice(0, 200);
  const sortHref = (key: SortKey) => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (pillar) p.set("pillar", pillar);
    if (validType) p.set("type", validType);
    if (q) p.set("q", q);
    p.set("sort", key);
    p.set("dir", key === sort ? (dir === "asc" ? "desc" : "asc") : SORTS.find((c) => c.key === key)!.first);
    return `/admin/articles/?${p}`;
  };
  const headCells = SORTS.map((c) => (
    <Link key={c.key} href={sortHref(c.key)} className={`inline-flex items-center gap-1 hover:text-navy-900 ${c.key === sort ? "text-navy-900" : ""}`} aria-sort={c.key === sort ? (dir === "asc" ? "ascending" : "descending") : undefined} title={`Sort by ${c.label.toLowerCase()}`}>
      {c.label}
      <span aria-hidden className={c.key === sort ? "" : "opacity-30"}>{c.key === sort ? (dir === "asc" ? "▲" : "▼") : "↕"}</span>
    </Link>
  ));
  return (
    <AdminPage title="Articles" actions={<div className="flex gap-2"><LinkButton href="/admin/articles/queue/" variant="secondary">Publish queue</LinkButton><LinkButton href="/admin/articles/new/">New article</LinkButton></div>}>
      <form className="mb-4 grid grid-cols-2 gap-2 text-sm sm:flex sm:flex-wrap">
        <input name="q" defaultValue={q} placeholder="Search titles" className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 sm:py-2" />
        <Dropdown name="status" ariaLabel="Status" defaultValue={status ?? ""} options={[{ value: "", label: "All (excl. archived)" }, { value: "SCHEDULED", label: "scheduled" }, ...STATUSES.map((s) => ({ value: s, label: s.replace("_", " ").toLowerCase() }))]} className="rounded-lg px-3 py-2.5 sm:py-2" />
        <Dropdown name="type" ariaLabel="Type" defaultValue={validType ?? ""} options={[{ value: "", label: "Guides and news" }, { value: "news", label: "News only" }, { value: "guides", label: "Guides only" }]} className="rounded-lg px-3 py-2.5 sm:py-2" />
        <Dropdown name="pillar" ariaLabel="Section" defaultValue={pillar ?? ""} options={[{ value: "", label: "All sections" }, ...PILLARS.map((p) => ({ value: p.pillar, label: p.title }))]} className="rounded-lg px-3 py-2.5 sm:py-2" />
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="dir" value={dir} />
        <button className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-medium sm:py-2">Filter</button>
      </form>
      <ResultCount
        shown={matched}
        total={everything}
        noun={["article", "articles"]}
        shownLimit={200}
        filters={[
          validStatus && validStatus.replace("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()),
          scheduledOnly && "Scheduled",
          validType === "news" && "News",
          validType === "guides" && "Guides",
          validPillar && pillarInfo(validPillar).title,
          q && `matching “${q}”`,
        ]}
      />
      <Table head={SORTS.map((c) => c.label)} headCells={headCells}>
        {shown.map((a) => (
          <tr key={a.id}>
            <td className="px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/admin/articles/${a.id}/`} className="font-medium hover:underline">
                  {a.isNews && <span className="mr-2 rounded bg-orange-600 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wider text-white">News</span>}
                  {a.title}
                </Link>
                <CopyButton text={a.title} iconOnly />
              </div>
            </td>
            <td className="px-4 py-3 text-slate-600">{pillarInfo(a.pillar).short}</td>
            <td className="px-4 py-3 text-slate-600">{a.keyword?.keyword ?? <span className="text-red-600">none</span>}</td>
            <td className="px-4 py-3 text-slate-600">{a.author?.name ?? "–"}</td>
            <td className="px-4 py-3">
              <StatusPill status={a.status} />
              {a.scheduledAt && a.status !== "PUBLISHED" && <div className="mt-1 text-xs font-medium text-violet-700">Scheduled · <LocalTime iso={a.scheduledAt.toISOString()} /></div>}
              {a.scheduleError && !a.scheduledAt && <div className="mt-1 text-xs font-medium text-red-700">Scheduled publish failed</div>}
            </td>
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
      {articles.length === 0 && <p className="mt-4 text-sm text-slate-500">{q || validStatus || validPillar || scheduledOnly ? "No articles match these filters." : "No articles yet."}</p>}
    </AdminPage>
  );
}
