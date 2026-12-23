import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, Container, PageHeader } from "@/components/ui";
import { Pagination } from "@/components/pagination";
import { prisma } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";
import { pillarInfo, PILLARS } from "@/lib/site";

const PER_PAGE = 24;
type Props = { searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const n = Number((await searchParams).page ?? 1);
  return pageMetadata({
    title: n > 1 ? `All relocation guides, page ${n}` : "All relocation guides",
    description: "Every PlanToRelocate guide, newest first: salaries and cost of living by city, renting abroad, visas and paperwork, money, jobs and moving with family.",
    path: n > 1 ? `/all-guides/?page=${n}` : "/all-guides/",
  });
}

const pageHref = (n: number) => (n === 1 ? "/all-guides/" : `/all-guides/?page=${n}`);

export default async function AllGuides({ searchParams }: Props) {
  const raw = (await searchParams).page;
  const page = raw === undefined ? 1 : Number(raw);
  // "?page=1", "?page=abc" and pages past the end are not real pages: 404 so they are never indexed as duplicates.
  if (!Number.isInteger(page) || page < 1 || (raw !== undefined && page === 1)) notFound();
  const [articles, total, byPillar, hubs] = await Promise.all([
    prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
    }),
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.article.groupBy({ by: ["pillar"], where: { status: "PUBLISHED" }, _count: true }),
    prisma.pillarHub.findMany({ where: { published: true }, select: { pillar: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (page > pages) notFound();
  const topics = PILLARS.map((p) => ({ ...p, n: byPillar.find((b) => b.pillar === p.pillar)?._count ?? 0 })).filter((p) => p.n > 0 && hubs.some((h) => h.pillar === p.pillar)); // only sections with a live page
  return (
    <Container>
      <Breadcrumbs items={[{ name: "All guides", path: "/all-guides/" }]} />
      <PageHeader title="All relocation guides" intro={`${total} guides, newest first.${pages > 1 ? ` Page ${page} of ${pages}.` : ""}`} />
      {topics.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2" aria-label="Guides by topic">
          {topics.map((t) => (
            <Link key={t.pillar} href={`/${t.slug}/`} className="rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
              {t.short} <span className="text-slate-400">{t.n}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => {
          const p = pillarInfo(a.pillar);
          return (
            <ArticleCard key={a.id} href={`/${p.slug}/${a.slug}/`} title={a.title} image={a.featuredImage} eyebrow={p.short}>
              {a.metaDescription}
            </ArticleCard>
          );
        })}
      </div>
      <Pagination page={page} pages={pages} href={pageHref} />
    </Container>
  );
}
