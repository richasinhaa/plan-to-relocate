import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, Container, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { AdSlot } from "@/components/ads";
import { prisma } from "@/lib/db";
import { notFoundOrRedirect } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { pillarBySlug } from "@/lib/site";

type Props = { params: Promise<{ pillar: string }>; searchParams: Promise<{ page?: string }> };
const PER_PAGE = 24;

async function load(slug: string) {
  const info = pillarBySlug(slug);
  if (!info) return null;
  const hub = await prisma.pillarHub.findUnique({ where: { pillar: info.pillar } });
  if (!hub?.published) return null;
  // No empty categories: a section with no published articles is a 404.
  const count = await prisma.article.count({ where: { pillar: info.pillar, status: "PUBLISHED" } });
  if (count === 0) return null;
  return { info, hub };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { pillar } = await params;
  const { page } = await searchParams;
  const d = await load(pillar);
  if (!d) return {};
  const n = Number(page ?? 1);
  return pageMetadata({
    title: d.hub.metaTitle || d.hub.title,
    description: d.hub.metaDescription || d.info.description,
    path: n > 1 ? `/${pillar}/?page=${n}` : `/${pillar}/`,
  });
}

export default async function PillarPage({ params, searchParams }: Props) {
  const { pillar } = await params;
  const d = await load(pillar);
  if (!d) return notFoundOrRedirect(`/${pillar}/`);
  const raw = (await searchParams).page;
  const page = raw === undefined ? 1 : Number(raw);
  // "?page=1", "?page=abc" and pages past the end are not real pages: 404 so they are never indexed as duplicates.
  if (!Number.isInteger(page) || page < 1 || (raw !== undefined && page === 1)) notFound();
  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where: { pillar: d.info.pillar, status: "PUBLISHED" },
      orderBy: [{ publishedAt: "desc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: { id: true, slug: true, title: true, metaDescription: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
    }),
    prisma.article.count({ where: { pillar: d.info.pillar, status: "PUBLISHED" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  if (page > pages) notFound();
  return (
    <Container>
      <Breadcrumbs items={[{ name: d.info.title, path: `/${pillar}/` }]} />
      <PageHeader title={d.hub.title} />
      {d.hub.intro && <Prose markdown={d.hub.intro} className="mb-10" />}
      <h2 className="mb-4 text-xl font-bold">All guides ({total})</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <ArticleCard key={a.id} href={`/${pillar}/${a.slug}/`} title={a.title} image={a.featuredImage}>
            {a.metaDescription}
          </ArticleCard>
        ))}
      </div>
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <a
              key={n}
              href={n === 1 ? `/${pillar}/` : `/${pillar}/?page=${n}`}
              aria-current={n === page ? "page" : undefined}
              className={`rounded-lg border px-3 py-1.5 text-sm ${n === page ? "border-navy-900 bg-navy-900 text-white" : "border-slate-300 bg-white"}`}
            >
              {n}
            </a>
          ))}
        </nav>
      )}
      <AdSlot position="hub-mid" path={`/${pillar}/`} />
    </Container>
  );
}
