import { prisma } from "@/lib/db";
import { liveServiceCountries } from "@/lib/services";
import { PILLARS, REGION_LABELS } from "@/lib/site";
import { TOOLS } from "@/lib/tools/registry";
import { liveClusters } from "@/lib/clusters";
import { HeaderNav } from "./header-nav";
import type { NavMenu } from "./nav-types";

export async function SiteHeader() {
  const [hubs, articles, countries, cities, nComparisons] = await Promise.all([
    prisma.pillarHub.findMany({ where: { published: true } }),
    prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 60,
      select: { slug: true, pillar: true, title: true },
    }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, orderBy: { name: "asc" }, select: { slug: true, name: true, region: true } }),
    prisma.city.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { name: "asc" },
      select: { slug: true, name: true, country: { select: { region: true } } },
    }),
    prisma.comparison.count({ where: { status: "PUBLISHED" } }),
  ]);
  const clusters = await liveClusters();
  const seriesColumn = clusters.length
    ? [{ heading: "Start here: guide series", links: [...clusters.map((c) => ({ label: c.name, href: `/guides/${c.slug}/` })), { label: "All guide series →", href: "/guides/" }] }]
    : [];
  const published = new Set(hubs.map((h) => h.pillar));

  const menus: NavMenu[] = [];
  const live = PILLARS.filter((p) => published.has(p.pillar) && articles.some((a) => a.pillar === p.pillar));
  // At most 3 guide menus (series + sections) get their own entry; with more, they share one "Guides" menu,
  // so the bar holds 6 menus at most and fits beside the search and "Compare cities" buttons.
  if (live.length + (seriesColumn.length ? 1 : 0) <= 3) {
    if (seriesColumn.length) menus.push({ label: "Series", href: "/guides/", columns: seriesColumn });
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
    menus.push({
      label: "Guides",
      href: `/${live[0].slug}/`,
      wide: true,
      columns: [...seriesColumn, ...live.map((p) => ({
        heading: p.title,
        links: [
          ...articles.filter((a) => a.pillar === p.pillar).slice(0, 3).map((a) => ({ label: a.title, href: `/${p.slug}/${a.slug}/` })),
          { label: `All ${p.short.toLowerCase()} guides →`, href: `/${p.slug}/` },
        ],
      }))],
    });
  }

  if (countries.length || cities.length) {
    const byRegion = (items: { region: string }[]) => [...new Set(items.map((i) => i.region))];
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
      { heading: "Plan your move", links: [...TOOLS.map((t) => ({ label: t.name, href: `/tools/${t.slug}/`, note: t.short })), { label: "Relocation Planner (PDF)", href: "/relocation-planner/", note: "Free printable moving checklist and workbook" }, { label: "Get help with your move", href: "/get-relocation-help/", note: "Tell us what you need and we reply by email" }] },
      { heading: "How it works", links: [{ label: "Our methodology", href: "/methodology/" }, { label: "All tools", href: "/tools/" }] },
    ],
  });

  // Drop any column left empty.
  for (const m of menus) if (m.columns) m.columns = m.columns.filter((c) => c.links.length > 0);
  return <HeaderNav menus={menus} />;
}
