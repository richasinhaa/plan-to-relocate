import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, LinkCard, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";
import { pillarInfo } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ title: "Search", path: "/search/", noindex: true });
}

export default async function SearchPage({ searchParams }: Props) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  type Hit = { href: string; title: string; type: string; text?: string | null };
  let hits: Hit[] = [];
  if (q.length >= 2) {
    const like = { contains: q, mode: "insensitive" as const };
    const [cities, countries, articles] = await Promise.all([
      prisma.city.findMany({ where: { status: "PUBLISHED", name: like }, include: { country: true }, take: 10 }),
      prisma.country.findMany({ where: { status: "PUBLISHED", name: like }, take: 10 }),
      prisma.article.findMany({
        where: { status: "PUBLISHED", OR: [{ title: like }, { metaDescription: like }, { body: like }] },
        take: 30,
        orderBy: { publishedAt: "desc" },
        select: { slug: true, pillar: true, title: true, metaDescription: true },
      }),
    ]);
    hits = [
      ...cities.map((c) => ({ href: `/cities/${c.slug}/`, title: c.name, type: "City", text: c.country.name })),
      ...countries.map((c) => ({ href: `/countries/${c.slug}/`, title: c.name, type: "Country" })),
      ...TOOLS.filter((t) => `${t.name} ${t.description}`.toLowerCase().includes(q.toLowerCase())).map((t) => ({ href: `/tools/${t.slug}/`, title: t.name, type: "Tool", text: t.short })),
      ...articles.map((a) => ({ href: `/${pillarInfo(a.pillar).slug}/${a.slug}/`, title: a.title, type: pillarInfo(a.pillar).short, text: a.metaDescription })),
    ];
    // Zero-result queries are a content-gap signal for the admin dashboard.
    prisma.searchLog.create({ data: { query: q.toLowerCase(), results: hits.length } }).catch(() => {});
  }
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Search", path: "/search/" }]} />
      <PageHeader title="Search" />
      <form action="/search/" className="flex max-w-xl gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search cities, countries and guides"
          aria-label="Search"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base"
          autoFocus
        />
        <button className="rounded-xl bg-navy-900 px-5 font-semibold text-white">Search</button>
      </form>
      {q.length >= 2 && (
        <div className="mt-8">
          <p className="mb-4 text-sm text-slate-600">
            {hits.length} result{hits.length === 1 ? "" : "s"} for &ldquo;{q}&rdquo;
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {hits.map((h) => (
              <LinkCard key={h.href} href={h.href} title={h.title} eyebrow={h.type}>
                {h.text}
              </LinkCard>
            ))}
          </div>
        </div>
      )}
    </Container>
  );
}
