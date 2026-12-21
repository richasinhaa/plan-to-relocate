import Link from "next/link";
import type { ContentStatus, Pillar } from "@prisma/client";
import { AdminPage, LinkButton, StatusPill, Table } from "@/components/admin/ui";
import { CopyButton } from "@/components/admin/copy-button";
import { prisma } from "@/lib/db";
import { PILLARS, pillarInfo } from "@/lib/site";
import { formatDate } from "@/lib/format";

const STATUSES: ContentStatus[] = ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "PUBLISHED", "NEEDS_REVIEW", "ARCHIVED"];

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ status?: string; pillar?: string; q?: string }> }) {
  const { status, pillar, q } = await searchParams;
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
        <button className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-medium sm:py-2">Filter</button>
      </form>
      <Table head={["Title", "Section", "Keyword", "Author", "Status", "Updated"]}>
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
            <td className="px-4 py-3 text-slate-500">{formatDate(a.updatedAt)}</td>
          </tr>
        ))}
      </Table>
      {articles.length === 0 && <p className="mt-4 text-sm text-slate-500">No articles yet.</p>}
    </AdminPage>
  );
}
