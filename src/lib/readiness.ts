import { prisma } from "@/lib/db";
import { liveServiceCountries } from "@/lib/services";
import { asGuide, CITY_GUIDE_SECTIONS } from "@/lib/guide";
import { STATIC_PAGES } from "@/content/pages";
import { TOOLS } from "@/lib/tools/registry";
import { dataPageReady } from "@/lib/data";
import { ROADMAP, articlePath } from "@/lib/roadmap";
import { CLUSTERS, liveClusters } from "@/lib/clusters";
import {
  MIN_ARTICLES_FOR_ADSENSE,
  MIN_ARTICLES_FOR_HUB,
  MIN_ARTICLE_WORDS,
  MIN_CITY_GUIDE_SECTIONS,
  PILLARS,
  isIndexable,
  pillarInfo,
} from "@/lib/site";

export type Check = { label: string; status: "pass" | "fail" | "manual"; detail: string; items?: string[] };

/** Every public path that currently resolves, used to find broken internal links. */
export async function publicPaths(): Promise<Set<string>> {
  const [hubs, articles, cities, countries, comparisons, authors] = await Promise.all([
    prisma.pillarHub.findMany({ where: { published: true } }),
    prisma.article.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, pillar: true } }),
    prisma.city.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, dataPagePublished: true, costItems: { where: { status: "VERIFIED" }, select: { definition: { select: { category: true } } } } } }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, select: { slug: true } }),
    prisma.comparison.findMany({ where: { status: "PUBLISHED" }, select: { slug: true } }),
    prisma.author.findMany({ select: { slug: true } }),
  ]);
  const paths = new Set<string>(["/", "/tools/", "/search/", "/relocation-planner/", "/get-relocation-help/"]);
  if (countries.length) paths.add("/countries/");
  if (cities.length) paths.add("/cities/");
  if (comparisons.length) paths.add("/compare/");
  if (authors.length) paths.add("/authors/");
  hubs.forEach((h) => paths.add(`/${pillarInfo(h.pillar).slug}/`));
  articles.forEach((a) => paths.add(`/${pillarInfo(a.pillar).slug}/${a.slug}/`));
  cities.forEach((c) => {
    paths.add(`/cities/${c.slug}/`);
    if (c.dataPagePublished && dataPageReady(c.costItems)) paths.add(`/cities/${c.slug}/cost-of-living/`);
  });
  countries.forEach((c) => paths.add(`/countries/${c.slug}/`));
  comparisons.forEach((c) => paths.add(`/compare/${c.slug}/`));
  authors.forEach((a) => paths.add(`/authors/${a.slug}/`));
  TOOLS.forEach((t) => paths.add(`/tools/${t.slug}/`));
  STATIC_PAGES.forEach((p) => paths.add(`/${p.slug}/`));
  // Guide series hubs (/guides/<series>/) that have enough published guides to be live.
  const series = await liveClusters();
  if (series.length) paths.add("/guides/");
  series.forEach((c) => paths.add(`/guides/${c.slug}/`));
  const services = await liveServiceCountries();
  if (services.length) paths.add("/services/");
  services.forEach((c) => paths.add(`/services/${c.slug}/`));
  return paths;
}

export function internalLinks(markdown: string): string[] {
  return [...markdown.matchAll(/\]\((\/[^)\s#?]*)/g)].map((m) => (m[1].endsWith("/") ? m[1] : `${m[1]}/`));
}

export async function adsenseReadiness(): Promise<Check[]> {
  const [articles, hubs, cities, countries, settings, ads] = await Promise.all([
    prisma.article.findMany({ where: { status: "PUBLISHED" }, include: { sources: { select: { id: true } } } }),
    prisma.pillarHub.findMany({ where: { published: true } }),
    prisma.city.findMany({ where: { status: "PUBLISHED" } }),
    prisma.country.findMany({ where: { status: "PUBLISHED" } }),
    prisma.siteSettings.findUnique({ where: { id: "singleton" } }),
    prisma.adSettings.findUnique({ where: { id: "singleton" } }),
  ]);
  const paths = await publicPaths();
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

  const thinArticles = articles.filter((a) => words(a.body) < MIN_ARTICLE_WORDS).map((a) => `${a.title} (${words(a.body)} words)`);
  const unsourced = articles.filter((a) => a.sources.length === 0).map((a) => a.title);
  const thinCities = cities
    .filter((c) => CITY_GUIDE_SECTIONS.filter((s) => asGuide(c.guide)[s.key]?.trim()).length < MIN_CITY_GUIDE_SECTIONS)
    .map((c) => c.name);
  const thinCountries = countries.filter((c) => !c.overview?.trim()).map((c) => c.name);
  const counts = new Map<string, number>();
  articles.forEach((a) => counts.set(a.pillar, (counts.get(a.pillar) ?? 0) + 1));
  const weakHubs = hubs.filter((h) => (counts.get(h.pillar) ?? 0) < MIN_ARTICLES_FOR_HUB).map((h) => `${pillarInfo(h.pillar).title} (${counts.get(h.pillar) ?? 0} articles)`);
  // A link to a page that isn't live yet is shown to readers as plain text (lib/live-links). It only counts as broken
  // if nothing is planned at that address: not a roadmap or drafted article, a draft city/country, or a city's data page.
  const [allArticles, allCities, allCountries] = await Promise.all([
    prisma.article.findMany({ select: { pillar: true, slug: true } }),
    prisma.city.findMany({ select: { slug: true } }),
    prisma.country.findMany({ select: { slug: true } }),
  ]);
  const planned = new Set<string>([
    ...ROADMAP.map(articlePath),
    ...allArticles.map((a) => `/${pillarInfo(a.pillar).slug}/${a.slug}/`),
    ...allCities.flatMap((c) => [`/cities/${c.slug}/`, `/cities/${c.slug}/cost-of-living/`]),
    ...allCountries.map((c) => `/countries/${c.slug}/`),
    "/guides/",
    ...CLUSTERS.map((c) => `/guides/${c.slug}/`),
  ]);
  const broken: string[] = [];
  let upcoming = 0;
  for (const a of articles)
    for (const l of internalLinks(a.body)) {
      if (paths.has(l)) continue;
      if (planned.has(l)) upcoming++;
      else broken.push(`${a.title} → ${l}`);
    }
  const has = (slug: string) => STATIC_PAGES.some((p) => p.slug === slug);
  const navPillars = PILLARS.filter((p) => hubs.some((h) => h.pillar === p.pillar)).length;

  return [
    {
      label: "Original, useful articles",
      status: articles.length >= MIN_ARTICLES_FOR_ADSENSE ? "pass" : "fail",
      detail: `${articles.length} published (target ${MIN_ARTICLES_FOR_ADSENSE}+ well-researched, original articles before applying).`,
    },
    { label: "About Us page", status: has("about") ? "pass" : "fail", detail: "/about/ is live." },
    { label: "Contact page", status: has("contact") ? "pass" : "fail", detail: "/contact/ has a contact form; messages arrive in Admin → Messages." },
    { label: "Privacy Policy", status: has("privacy-policy") ? "pass" : "fail", detail: "/privacy-policy/ is live. Have it reviewed by a qualified professional before launch." },
    { label: "Terms and Conditions", status: has("terms") ? "pass" : "fail", detail: "/terms/ and /disclaimer/ are live." },
    {
      label: "Clear navigation and working categories",
      status: navPillars > 0 && weakHubs.length === 0 ? "pass" : "fail",
      detail: navPillars === 0 ? "No sections are published yet, so the menu only shows Destinations and Tools." : weakHubs.length ? `Sections with fewer than ${MIN_ARTICLES_FOR_HUB} articles:` : `${navPillars} sections published, each with ${MIN_ARTICLES_FOR_HUB}+ articles.`,
      items: weakHubs,
    },
    { label: "Responsive mobile design", status: "manual", detail: "Built mobile-first. Confirm with a Lighthouse or PageSpeed Insights run on the live domain." },
    {
      label: "No copied or thin content",
      status: thinArticles.length + unsourced.length + thinCities.length + thinCountries.length === 0 ? "pass" : "fail",
      detail: "Flags short or unsourced articles and published destinations without researched content. Originality itself needs an editor's check.",
      items: [
        ...thinArticles.map((t) => `Short article: ${t}`),
        ...unsourced.map((t) => `No sources: ${t}`),
        ...thinCities.map((t) => `City guide under ${MIN_CITY_GUIDE_SECTIONS} sections: ${t}`),
        ...thinCountries.map((t) => `Country without overview: ${t}`),
      ],
    },
    {
      label: "No broken pages or empty categories",
      status: broken.length === 0 && weakHubs.length === 0 ? "pass" : "fail",
      detail: broken.length
        ? "Internal links pointing to pages that don't exist and aren't planned:"
        : `No broken internal links in published articles.${upcoming ? ` ${upcoming} link${upcoming === 1 ? " points" : "s point"} to guides or pages that aren't published yet; readers see plain text until each one goes live, then it becomes a link by itself.` : ""}`,
      items: broken,
    },
    {
      label: "Proper cookie and privacy disclosures",
      status: "manual",
      detail:
        "/cookie-policy/ and /privacy-policy/ are live, and Google Consent Mode v2 is built in: in the UK, EEA and Switzerland, analytics and ad cookies stay off until the visitor accepts. One step only you can do: in AdSense → Privacy & messaging → European regulations, create and publish the consent message (Google-certified CMP), and the same for UK. Then mark this done by checking the message appears on a visit from the UK or EU.",
    },
    {
      label: "Site open to search engines",
      status: isIndexable() ? "pass" : "fail",
      detail: isIndexable() ? "Search engines can index the site." : "SITE_INDEXABLE=false, so the site is noindex. Remove that variable in Railway to open it.",
    },
    {
      label: "ads.txt",
      status: ads?.publisherId ? "pass" : "manual",
      detail: ads?.publisherId ? `/ads.txt lists ${ads.publisherId}.` : "Add your AdSense publisher ID in Settings & ads once you have an account.",
    },
  ];
}
