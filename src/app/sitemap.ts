import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { dataPageReady, comparisonReady } from "@/lib/data";
import { absoluteUrl, isIndexable, pillarInfo, PILLARS } from "@/lib/site";
import { STATIC_PAGES } from "@/content/pages";
import { TOOLS } from "@/lib/tools/registry";
import { liveServiceCountries } from "@/lib/services";
import { liveClusters } from "@/lib/clusters";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexable()) return [];
  const [hubs, articles, cities, countries, comparisons, authors] = await Promise.all([
    prisma.pillarHub.findMany({ where: { published: true } }),
    prisma.article.findMany({ where: { status: "PUBLISHED", noindex: false }, select: { slug: true, pillar: true, lastSubstantiveAt: true, publishedAt: true } }),
    prisma.city.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, lastSubstantiveAt: true, updatedAt: true, dataPagePublished: true, costItems: { where: { status: "VERIFIED" }, select: { definition: { select: { category: true } } } } },
    }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, lastSubstantiveAt: true, updatedAt: true } }),
    prisma.comparison.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, lastSubstantiveAt: true, updatedAt: true } }),
    prisma.author.findMany({ select: { slug: true } }),
  ]);
  const [services, clusters] = await Promise.all([liveServiceCountries(), liveClusters()]);
  const u = (path: string, lastModified?: Date | null) => ({ url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}) });
  return [
    u("/"),
    ...PILLARS.filter((p) => hubs.some((h) => h.pillar === p.pillar) && articles.some((a) => a.pillar === p.pillar)).map((p) => u(`/${p.slug}/`)),
    ...(articles.length ? [u("/all-guides/")] : []),
    ...(clusters.length ? [u("/my-move-plan/")] : []),
    ...(clusters.length ? [u("/guides/"), ...clusters.map((c) => u(`/guides/${c.slug}/`))] : []),
    ...articles.map((a) => u(`/${pillarInfo(a.pillar).slug}/${a.slug}/`, a.lastSubstantiveAt ?? a.publishedAt)),
    ...(countries.length ? [u("/countries/")] : []),
    ...(cities.length ? [u("/cities/")] : []),
    ...countries.map((c) => u(`/countries/${c.slug}/`, c.lastSubstantiveAt)),
    ...cities.map((c) => u(`/cities/${c.slug}/`, c.lastSubstantiveAt)),
    ...cities.filter((c) => c.dataPagePublished && dataPageReady(c.costItems)).map((c) => u(`/cities/${c.slug}/cost-of-living/`)),
    ...(comparisons.length ? [u("/compare/")] : []),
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
