import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { dataPageReady, comparisonReady } from "@/lib/data";
import { absoluteUrl, isIndexable, pillarInfo, PILLARS } from "@/lib/site";
import { STATIC_PAGES } from "@/content/pages";
import { TOOLS } from "@/lib/tools/registry";
import { liveServiceCountries } from "@/lib/services";
import { liveClusters } from "@/lib/clusters";
import { storyGuides, storyPath } from "@/lib/stories";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexable()) return [];
  const [hubs, articles, cities, countries, comparisons, authors] = await Promise.all([
    prisma.pillarHub.findMany({ where: { published: true } }),
    prisma.article.findMany({ where: { status: "PUBLISHED", noindex: false }, select: { slug: true, pillar: true, isNews: true, lastSubstantiveAt: true, publishedAt: true, featuredImage: { select: { url: true } } } }),
    prisma.city.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, lastSubstantiveAt: true, updatedAt: true, dataPagePublished: true, costItems: { where: { status: "VERIFIED" }, select: { retrievedOn: true, definition: { select: { category: true } } } } },
    }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, lastSubstantiveAt: true, updatedAt: true } }),
    prisma.comparison.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, lastSubstantiveAt: true, updatedAt: true } }),
    prisma.author.findMany({ select: { slug: true } }),
  ]);
  const [services, clusters, stories] = await Promise.all([liveServiceCountries(), liveClusters(), storyGuides()]);
  const u = (path: string, lastModified?: Date | null, image?: string | null) => ({
    url: absoluteUrl(path),
    ...(lastModified ? { lastModified } : {}),
    // Image sitemap entries help the featured photos show in Google Images, another way in for long-tail searches.
    ...(image ? { images: [absoluteUrl(image)] } : {}),
  });
  const newest = (dates: (Date | null | undefined)[]) => dates.reduce<Date | null>((m, d) => (d && (!m || d > m) ? d : m), null);
  const articleDate = (a: (typeof articles)[number]) => a.lastSubstantiveAt ?? a.publishedAt;
  return [
    u("/", newest(articles.map(articleDate))),
    ...PILLARS.filter((p) => hubs.some((h) => h.pillar === p.pillar) && articles.some((a) => a.pillar === p.pillar)).map((p) =>
      u(`/${p.slug}/`, newest(articles.filter((a) => a.pillar === p.pillar).map(articleDate))),
    ),
    ...(articles.length ? [u("/all-guides/", newest(articles.map(articleDate)))] : []),
    ...(clusters.length ? [u("/my-move-plan/")] : []),
    ...(clusters.length ? [u("/guides/"), ...clusters.map((c) => u(`/guides/${c.slug}/`))] : []),
    ...articles.map((a) => u(`/${pillarInfo(a.pillar).slug}/${a.slug}/`, articleDate(a), a.featuredImage?.url)),
    ...(articles.some((a) => a.isNews) ? [u("/news/", newest(articles.filter((a) => a.isNews).map((a) => a.publishedAt)))] : []),
    ...(stories.length ? [u("/stories/", newest(stories.map((a) => a.lastSubstantiveAt ?? a.publishedAt)))] : []),
    ...stories.map((a) => u(storyPath(a), a.lastSubstantiveAt ?? a.publishedAt, a.featuredImage?.url)),
    ...(countries.length ? [u("/countries/", newest(countries.map((c) => c.lastSubstantiveAt)))] : []),
    ...(cities.length ? [u("/cities/", newest(cities.map((c) => c.lastSubstantiveAt)))] : []),
    ...countries.map((c) => u(`/countries/${c.slug}/`, c.lastSubstantiveAt)),
    ...cities.map((c) => u(`/cities/${c.slug}/`, c.lastSubstantiveAt)),
    ...cities.filter((c) => c.dataPagePublished && dataPageReady(c.costItems)).map((c) => u(`/cities/${c.slug}/cost-of-living/`, newest(c.costItems.map((f) => f.retrievedOn)))),
    ...(comparisons.length ? [u("/compare/", newest(comparisons.map((c) => c.lastSubstantiveAt)))] : []),
    ...comparisons.map((c) => u(`/compare/${c.slug}/`, c.lastSubstantiveAt)),
    ...(services.length ? [u("/services/"), ...services.map((c) => u(`/services/${c.slug}/`))] : []),
    u("/services/list-your-company/"),
    u("/tools/"),
    u("/relocation-planner/"),
    u("/free-checklists/"),
    u("/get-relocation-help/"),
    ...TOOLS.filter((t) => t.slug !== "city-comparison" || cities.filter((c) => comparisonReady(c.costItems)).length >= 2).map((t) => u(`/tools/${t.slug}/`)),
    ...(authors.length ? [u("/authors/")] : []),
    ...authors.map((a) => u(`/authors/${a.slug}/`)),
    ...STATIC_PAGES.map((p) => u(`/${p.slug}/`)),
  ];
}
