import { prisma } from "@/lib/db";
import { liveServiceCountries } from "@/lib/services";
import { PILLARS, REGION_LABELS } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";
import { getTopic, liveClusters, publishedRefs, slugify } from "@/lib/clusters";
import { COUNTRY_PRIORITY } from "@/lib/home-images";
import { HeaderNav } from "./header-nav";
import { currentReader } from "@/lib/reader";
import type { NavMenu } from "./nav-types";

export async function SiteHeader() {
  const [hubs, articles, countries, cities, nComparisons, nAuthors, nNews] = await Promise.all([
    prisma.pillarHub.findMany({ where: { published: true } }),
    prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, pillar: true, title: true },
    }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, orderBy: { name: "asc" }, select: { slug: true, name: true, region: true } }),
    prisma.city.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { name: "asc" },
      select: { slug: true, name: true, country: { select: { region: true, slug: true } } },
    }),
    prisma.comparison.count({ where: { status: "PUBLISHED" } }),
    prisma.author.count(),
    prisma.article.count({ where: { isNews: true, status: "PUBLISHED" } }),
  ]);
  const clusters = await liveClusters();
  const journeyLink = (c: (typeof clusters)[number]) => ({ label: c.name, href: `/guides/${c.slug}/` });
  const byKind = (...k: (typeof clusters)[number]["kind"][]) => clusters.filter((c) => k.includes(c.kind));
  const published = new Set(hubs.map((h) => h.pillar));

  const menus: NavMenu[] = [];
  // The site's main idea comes first: country journeys you follow stage by stage, then topic series.
  if (clusters.length) {
    menus.push({
      label: "Journeys",
      href: "/guides/",
      wide: true,
      columns: [
        { heading: "Country journeys", links: byKind("destination").map(journeyLink) },
        ...(byKind("deciding", "origin").length ? [{ heading: "Still deciding, or leaving", links: byKind("deciding", "origin").map(journeyLink) }] : []),
        {
          heading: "Start here",
          links: [
            { label: "My move plan", href: "/my-move-plan/", note: "Four questions, one step-by-step plan" },
            { label: "All journeys →", href: "/guides/", note: "Pick the one that matches your move" },
            ...(nNews ? [{ label: "Latest news", href: "/news/", note: "Visa, fee and rule changes as they're announced" }] : []),
            { label: "Every guide, newest first →", href: "/all-guides/" },
            { label: "Printable relocation planner", href: "/relocation-planner/", note: "PDF workbook" },
          ],
        },
      ],
    });
  }
  const live = PILLARS.filter((p) => published.has(p.pillar) && articles.some((a) => a.pillar === p.pillar));
  // At most 2 sections get their own entry; with more, they share one "Guides" menu,
  // so the bar holds 6 menus at most and fits beside the search and "Find your journey" buttons.
  if (live.length <= 2) {
    for (const p of live) {
      const latest = articles.filter((a) => a.pillar === p.pillar).slice(0, 6);
      menus.push({
        label: p.short,
        href: `/${p.slug}/`,
        columns: [
          { heading: p.title, links: [{ label: `All ${p.short.toLowerCase()} guides`, href: `/${p.slug}/` }, ...latest.map((a) => ({ label: a.title, href: `/${p.slug}/${a.slug}/` }))] },
        ],
      });
    }
  } else {
    // Topic series: each section page groups its guides into series, whatever the country.
    const liveRefs = await publishedRefs();
    menus.push({
      label: "Topics",
      href: `/${live[0].slug}/`,
      wide: true,
      columns: [...live.map((p) => ({
        heading: p.title,
        links: [
          ...(getTopic(p.slug)?.groups ?? [])
            .filter((g) => g.articles.some((ref) => liveRefs.has(ref)))
            .slice(0, 3)
            .map((g) => ({ label: g.name, href: `/${p.slug}/#${slugify(g.name)}` })),
          { label: `All ${p.short.toLowerCase()} guides →`, href: `/${p.slug}/` },
        ],
      }))],
    });
  }

  if (countries.length || cities.length) {
    // Owner's market priority: USA first, then Canada, Europe, the Middle East, then the rest.
    const regionOrder = ["NORTH_AMERICA", "EUROPE", "MIDDLE_EAST", "ASIA_PACIFIC", "OTHER"];
    const rank = (slug: string) => (COUNTRY_PRIORITY.indexOf(slug) + 1 || 99);
    countries.sort((x, y) => rank(x.slug) - rank(y.slug) || x.name.localeCompare(y.name));
    cities.sort((x, y) => rank(x.country.slug) - rank(y.country.slug) || x.name.localeCompare(y.name));
    const byRegion = (items: { region: string }[]) =>
      [...new Set(items.map((i) => i.region))].sort((x, y) => (regionOrder.indexOf(x) + 1 || 99) - (regionOrder.indexOf(y) + 1 || 99));
    const cityLinks = cities.map((c) => ({ label: c.name, href: `/cities/${c.slug}/`, region: c.country.region }));
    menus.push({
      label: "Destinations",
      href: countries.length ? "/countries/" : "/cities/",
      columns: [
        ...(countries.length
          ? [{ heading: "Countries", links: [...countries.map((c) => ({ label: c.name, href: `/countries/${c.slug}/` })), { label: "All countries", href: "/countries/" }] }]
          : []),
        ...byRegion(cityLinks).slice(0, 2).map((region) => ({
          heading: `Cities · ${REGION_LABELS[region] ?? region}`,
          links: cityLinks.filter((c) => c.region === region).map(({ label, href }) => ({ label, href })),
        })),
        {
          heading: "More cities",
          links: [
            ...byRegion(cityLinks).slice(2).flatMap((region) => cityLinks.filter((c) => c.region === region).map(({ label, href }) => ({ label, href }))),
            ...(cities.length ? [{ label: "All cities", href: "/cities/" }] : []),
            ...(nComparisons ? [{ label: "Comparisons", href: "/compare/" }] : []),
          ],
        },
      ],
    });
  }

  const services = await liveServiceCountries();
  if (services.length) {
    menus.push({
      label: "Services",
      href: "/services/",
      columns: [
        { heading: "Find relocation services", links: [...services.map((c) => ({ label: c.name, href: `/services/${c.slug}/` })), { label: "All countries", href: "/services/" }, { label: "Get help with your move", href: "/get-relocation-help/" }] },
      ],
    });
  }

  menus.push({
    label: "Tools",
    href: "/tools/",
    columns: [
      { heading: "Plan your move", links: [...TOOLS.map((t) => ({ label: t.name, href: `/tools/${t.slug}/`, note: t.short })), { label: "Relocation Planner (PDF)", href: "/relocation-planner/", note: "Printable moving checklist and workbook" }, { label: "Checklists (PDF)", href: "/free-checklists/", note: "Documents, renting, kids, pets, packing and more" }, { label: "Get help with your move", href: "/get-relocation-help/", note: "Tell us what you need and we reply by email" }] },
      { heading: "How it works", links: [{ label: "Our methodology", href: "/methodology/" }, { label: "All tools", href: "/tools/" }] },
    ],
  });

  // Drop any column left empty.
  for (const m of menus) if (m.columns) m.columns = m.columns.filter((c) => c.links.length > 0);
  // The phone menu also carries every company and legal page from the footer, so nothing is out of reach there.
  const about = [
    { label: "About PlanToRelocate", href: "/about/" },
    { label: "Contact", href: "/contact/" },
    { label: "Get help with your move", href: "/get-relocation-help/" },
    { label: "How we research", href: "/methodology/" },
    { label: "Editorial policy", href: "/editorial-policy/" },
    { label: "Fact-checking policy", href: "/fact-checking-policy/" },
    { label: "Corrections", href: "/corrections/" },
    { label: "How we make money", href: "/how-we-make-money/" },
    ...(nAuthors > 0 ? [{ label: "Authors", href: "/authors/" }] : []),
  ];
  const legal = [
    { label: "Privacy", href: "/privacy-policy/" },
    { label: "Cookies", href: "/cookie-policy/" },
    { label: "Terms", href: "/terms/" },
    { label: "Disclaimer", href: "/disclaimer/" },
  ];
  const signedIn = Boolean(await currentReader().catch(() => null));
  return <HeaderNav menus={menus} about={about} legal={legal} signedIn={signedIn} />;
}
