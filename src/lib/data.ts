import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import type { Pillar } from "@prisma/client";
import { prisma } from "@/lib/db";
import { MIN_CATEGORIES_FOR_COMPARISON, MIN_CATEGORIES_FOR_DATA_PAGE, MIN_FIGURES_FOR_COMPARISON, MIN_FIGURES_FOR_DATA_PAGE } from "@/lib/site";
import type { Rate } from "@/lib/tools/currency";

export const getSettings = cache(async () => {
  const s = await prisma.siteSettings.findUnique({ where: { id: "singleton" } });
  return s ?? { id: "singleton", contactEmail: "myplantorelocate@gmail.com", siteTagline: "Your World. Your Next Move.", updatedAt: new Date() };
});

export const getAdSettings = cache(async () => {
  return prisma.adSettings.findUnique({ where: { id: "singleton" } });
});

export const getPublishedPillars = cache(async () => {
  const hubs = await prisma.pillarHub.findMany({ where: { published: true } });
  return new Set(hubs.map((h) => h.pillar));
});

/** Live sections (published hub with at least one published article), in menu order, with article counts. */
export const liveSections = cache(async () => {
  const [hubs, counts] = await Promise.all([
    prisma.pillarHub.findMany({ where: { published: true }, select: { pillar: true } }),
    prisma.article.groupBy({ by: ["pillar"], where: { status: "PUBLISHED" }, _count: { _all: true } }),
  ]);
  const live = new Set(hubs.map((h) => h.pillar));
  const n = new Map(counts.map((c) => [c.pillar, c._count._all]));
  return { live, count: (p: Pillar) => (live.has(p) ? n.get(p) ?? 0 : 0) };
});

/** Look up a redirect for a missing path; otherwise 404. Call instead of notFound() on public pages. */
export async function notFoundOrRedirect(path: string): Promise<never> {
  const normalised = path.endsWith("/") ? path : `${path}/`;
  const r = await prisma.redirect.findFirst({ where: { fromPath: { in: [normalised, normalised.slice(0, -1)] } } });
  if (r) {
    prisma.redirect.update({ where: { id: r.id }, data: { hits: { increment: 1 } } }).catch(() => {});
    permanentRedirect(r.toPath);
  }
  notFound();
}

export const articleInclude = {
  author: true,
  reviewer: true,
  sources: true,
  cities: { select: { slug: true, name: true } },
  countries: { select: { slug: true, name: true } },
  keyword: { select: { keyword: true, secondary: true } },
  featuredImage: { select: { id: true, url: true, width: true, height: true, alt: true, credit: true } },
  // Only the soonest check is needed on the page: it sets the review date and the overdue notice.
  figures: { select: { nextCheck: true }, orderBy: { nextCheck: "asc" }, take: 1 },
} as const;

export async function latestArticles(take = 6, where: { pillar?: Pillar; citySlug?: string; countrySlug?: string } = {}) {
  return prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      // News has its own page and homepage strip; guide listings stay evergreen.
      isNews: false,
      ...(where.pillar ? { pillar: where.pillar } : {}),
      ...(where.citySlug ? { cities: { some: { slug: where.citySlug } } } : {}),
      ...(where.countrySlug ? { countries: { some: { slug: where.countrySlug } } } : {}),
    },
    orderBy: [{ lastSubstantiveAt: "desc" }, { publishedAt: "desc" }],
    take,
    select: { id: true, slug: true, pillar: true, title: true, summary: true, metaDescription: true, publishedAt: true, lastSubstantiveAt: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
  });
}

export async function publishedCities() {
  return prisma.city.findMany({
    where: { status: "PUBLISHED" },
    include: { country: { select: { slug: true, name: true, region: true, currencyCode: true } } },
    orderBy: { name: "asc" },
  });
}

export async function publishedCountries() {
  return prisma.country.findMany({
    where: { status: "PUBLISHED" },
    include: { cities: { where: { status: "PUBLISHED" }, select: { slug: true, name: true } } },
    orderBy: { name: "asc" },
  });
}

/** Verified figures only: unverified data never reaches the public site. */
export async function verifiedFigures(scope: { cityId?: string; countryId?: string }) {
  return prisma.costItem.findMany({
    where: { status: "VERIFIED", ...(scope.cityId ? { cityId: scope.cityId } : { countryId: scope.countryId, cityId: null }) },
    include: { definition: true },
    orderBy: [{ definition: { category: "asc" } }, { definition: { label: "asc" } }],
  });
}

export function dataPageReady(figures: { definition: { category: string } }[]): boolean {
  const cats = new Set(figures.map((f) => f.definition.category));
  return figures.length >= MIN_FIGURES_FOR_DATA_PAGE && cats.size >= MIN_CATEGORIES_FOR_DATA_PAGE;
}

export function comparisonReady(figures: { definition: { category: string } }[]): boolean {
  const cats = new Set(figures.map((f) => f.definition.category));
  return figures.length >= MIN_FIGURES_FOR_COMPARISON && cats.size >= MIN_CATEGORIES_FOR_COMPARISON;
}

/** Latest rate per currency pair, for tools and the currency toggle. */
export async function latestRates(): Promise<Rate[]> {
  const rows = await prisma.exchangeRate.findMany({ orderBy: { asOf: "desc" } });
  const seen = new Set<string>();
  const out: Rate[] = [];
  for (const r of rows) {
    const k = `${r.base}-${r.quote}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ base: r.base, quote: r.quote, rate: Number(r.rate), asOf: r.asOf.toISOString() });
  }
  return out;
}

export async function publishedComparisons(take?: number) {
  return prisma.comparison.findMany({
    where: { status: "PUBLISHED" },
    include: { cityA: { select: { name: true, slug: true } }, cityB: { select: { name: true, slug: true } } },
    orderBy: { updatedAt: "desc" },
    ...(take ? { take } : {}),
  });
}

/**
 * Related guides: most shared cities, then countries, then the same section. Ties go to the next guides in
 * date order after this one (wrapping round), so every guide gets links, not just the newest few.
 */
export async function relatedArticles(a: { id: string; pillar: Pillar; cities: { slug: string }[]; countries: { slug: string }[] }, take = 6) {
  const all = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    select: { id: true, pillar: true, cities: { select: { slug: true } }, countries: { select: { slug: true } } },
  });
  const cities = new Set(a.cities.map((c) => c.slug));
  const countries = new Set(a.countries.map((c) => c.slug));
  const self = all.findIndex((x) => x.id === a.id);
  const ids = all
    .map((x, i) => ({
      id: x.id,
      gap: (i - self + all.length) % all.length,
      score: 3 * x.cities.filter((c) => cities.has(c.slug)).length + 2 * x.countries.filter((c) => countries.has(c.slug)).length + (x.pillar === a.pillar ? 1 : 0),
    }))
    .filter((x) => x.id !== a.id && x.score > 0)
    .sort((x, y) => y.score - x.score || x.gap - y.gap)
    .slice(0, take)
    .map((x) => x.id);
  const rows = await prisma.article.findMany({
    where: { id: { in: ids } },
    select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
  });
  return rows.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id));
}
