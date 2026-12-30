import { prisma } from "@/lib/db";
import { dataPageReady } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { pillarInfo } from "@/lib/site";

/**
 * Homepage content that changes on its own: verified cost figures that rotate daily, and the guides
 * people read most this week. Nothing here is typed in by hand; every figure carries its source and date.
 */

// Figures people find surprising enough to click, with a short plain-English label.
const FIGURE_LABELS: Record<string, string> = {
  rent_1bed_official_monthly: "Typical 1-bedroom rent",
  rent_1bed_centre_monthly: "1-bedroom rent in the centre",
  rent_2bed_official_monthly: "Typical 2-bedroom rent",
  median_gross_salary_annual: "Median full-time salary",
  minimum_wage_hourly: "Minimum wage",
  childcare_fulltime_monthly: "Full-time childcare",
  intl_primary_school_annual: "International primary school",
  transit_monthly_pass: "Monthly transit pass",
  health_insurance_individual_monthly: "Private health insurance",
  cappuccino: "A cappuccino",
};
const UNIT_SHORT: Record<string, string> = { "per month": "/month", "per year": "/year", "per hour": "/hour", "per cup": "" };

// "2026-12" → "Dec 2026"; other forms ("2026", "2026-Q3", "2026-27 school year") stay as they are.
function readablePeriod(p: string) {
  const m = p.match(/^(\d{4})-(\d{2})$/);
  if (!m) return p;
  return new Date(Date.UTC(+m[1], +m[2] - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export type HomeFigure = { id: string; label: string; place: string; value: string; unit: string; source: string; period: string; href: string };

export async function figuresWorthKnowing(count = 6): Promise<HomeFigure[]> {
  const items = await prisma.costItem.findMany({
    where: { status: "VERIFIED", cityId: { not: null }, definition: { key: { in: Object.keys(FIGURE_LABELS) } }, city: { status: "PUBLISHED" } },
    select: {
      id: true,
      value: true,
      currencyCode: true,
      sourceName: true,
      referencePeriod: true,
      definition: { select: { key: true, unit: true } },
      city: { select: { id: true, name: true, slug: true, dataPagePublished: true } },
    },
  });
  if (!items.length) return [];
  // City cost pages that are live, so each figure links somewhere with the full picture.
  const cityIds = [...new Set(items.map((i) => i.city!.id))];
  const cityFigures = await prisma.costItem.findMany({ where: { status: "VERIFIED", cityId: { in: cityIds } }, select: { cityId: true, definition: { select: { category: true } } } });
  const dataPage = new Set(cityIds.filter((id) => dataPageReady(cityFigures.filter((f) => f.cityId === id))));

  // A new set each day, the same for everyone that day: shuffle with the date as the seed,
  // then take one figure per city and per kind, so the row never repeats a city or a measure.
  const day = Math.floor(Date.now() / 86_400_000);
  const score = (id: string) => {
    let h = day * 2654435761;
    for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 2246822519) >>> 0;
    return h;
  };
  const picked: typeof items = [];
  const cities = new Set<string>();
  const kinds = new Set<string>();
  for (const i of [...items].sort((a, b) => score(a.id) - score(b.id))) {
    if (cities.has(i.city!.id) || kinds.has(i.definition.key)) continue;
    picked.push(i);
    cities.add(i.city!.id);
    kinds.add(i.definition.key);
    if (picked.length === count) break;
  }
  return picked.map((i) => ({
    id: i.id,
    label: FIGURE_LABELS[i.definition.key],
    place: i.city!.name,
    value: formatMoney(Number(i.value), i.currencyCode, { maximumFractionDigits: Number(i.value) < 100 ? 2 : 0 }),
    unit: UNIT_SHORT[i.definition.unit] ?? "",
    source: i.sourceName,
    period: readablePeriod(i.referencePeriod),
    href: i.city!.dataPagePublished && dataPage.has(i.city!.id) ? `/cities/${i.city!.slug}/cost-of-living/` : `/cities/${i.city!.slug}/`,
  }));
}

export type PopularGuide = { id: string; href: string; title: string; label: string; views: number };

/** The most-opened guides over the last 7 days (daily totals; no personal data). */
export async function mostReadThisWeek(take = 5, exclude: string[] = []): Promise<PopularGuide[]> {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const rows = await prisma.articleDailyStat.groupBy({
    by: ["articleId"],
    where: { day: { gte: since }, articleId: { notIn: exclude }, article: { status: "PUBLISHED" } },
    _sum: { views: true },
    orderBy: { _sum: { views: "desc" } },
    take,
  });
  const top = rows.filter((r) => (r._sum.views ?? 0) > 0);
  if (!top.length) return [];
  const articles = await prisma.article.findMany({ where: { id: { in: top.map((r) => r.articleId) } }, select: { id: true, slug: true, pillar: true, title: true } });
  return top.flatMap((r) => {
    const a = articles.find((x) => x.id === r.articleId);
    if (!a) return [];
    const p = pillarInfo(a.pillar);
    return [{ id: a.id, href: `/${p.slug}/${a.slug}/`, title: a.title, label: p.short, views: r._sum.views ?? 0 }];
  });
}
