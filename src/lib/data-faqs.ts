import { formatDate, formatMoney } from "@/lib/format";
import type { Figure } from "@/lib/tools/city-compare";
import type { CityFigures } from "@/lib/tools/city-options";
import { convert, type Rate } from "@/lib/tools/currency";

/**
 * Question-and-answer pairs built only from verified figures, for the long-tail questions people type into search
 * ("how much is rent in Dubai", "is Toronto cheaper than Seattle"). Each answer quotes the figure, its source and
 * its period, so the visible FAQ and its FAQPage structured data say exactly what the data says and nothing more.
 * A question is left out when the figure behind it is missing.
 */

export type Faq = { q: string; a: string };
type Fig = Figure & { retrievedOn?: Date | string | null };

const money = (f: Fig) => formatMoney(f.value, f.currency);
const per = (unit: string) => unit.replace(/^per /, "a ");
function cite(f: Fig): string {
  const parts = [f.sourceName, f.referencePeriod].filter(Boolean).join(", ");
  const checked = f.retrievedOn ? `, checked ${formatDate(f.retrievedOn)}` : "";
  return parts ? ` (${parts}${checked})` : "";
}
/** Figures first, so the answer reads well as a search snippet, then one "Sources" line naming each source once. */
function answer(figs: Fig[], extra = ""): string {
  const lines = figs.map((f) => `${f.label}: ${money(f)} ${f.unit}.`).join(" ");
  const seen = new Set<string>();
  const srcs = figs
    .map((f) => [f.sourceName, f.referencePeriod].filter(Boolean).join(", "))
    .filter((x) => x && !seen.has(x) && seen.add(x));
  const checked = figs.map((f) => f.retrievedOn).filter(Boolean).map((d) => new Date(d!)).sort((x, y) => y.getTime() - x.getTime())[0];
  const src = srcs.length ? ` Source${srcs.length > 1 ? "s" : ""}: ${srcs.join("; ")}${checked ? `, checked ${formatDate(checked)}` : ""}.` : "";
  return `${lines}${extra ? ` ${extra}` : ""}${src}`;
}

function pick(byKey: Map<string, Fig>, keys: string[]): Fig[] {
  return keys.map((k) => byKey.get(k)).filter((f): f is Fig => !!f);
}

export function cityCostFaqs(city: string, figures: Fig[]): Faq[] {
  const byKey = new Map(figures.map((f) => [f.key, f]));
  const out: Faq[] = [];

  const rent = pick(byKey, ["rent_1bed_centre_monthly", "rent_1bed_outside_monthly", "rent_1bed_official_monthly", "rent_2bed_official_monthly", "rent_3bed_centre_monthly", "rent_3bed_outside_monthly"]);
  if (rent.length)
    out.push({
      q: `How much is rent in ${city}?`,
      a: answer(rent, "Rents vary by neighborhood, building and season, so use these as a starting point when you search."),
    });

  const bills = pick(byKey, ["utilities_basic_85m2_monthly", "internet_home_monthly", "mobile_plan_monthly"]);
  if (bills.length)
    out.push({ q: `How much are utilities, internet and a phone plan in ${city}?`, a: answer(bills) });

  const transit = pick(byKey, ["transit_monthly_pass", "transit_single_ticket", "petrol_litre"]);
  if (transit.length)
    out.push({ q: `How much does public transport cost in ${city}?`, a: answer(transit) });

  const food = pick(byKey, ["meal_inexpensive", "meal_midrange_for_two", "cappuccino", "milk_1l", "bread_500g", "eggs_12", "chicken_breast_1kg"]);
  if (food.length >= 2)
    out.push({ q: `How much do food and eating out cost in ${city}?`, a: answer(food) });

  const health = pick(byKey, ["health_insurance_individual_monthly", "gp_visit_private"]);
  if (health.length)
    out.push({ q: `How much does healthcare cost in ${city}?`, a: answer(health) });

  const family = pick(byKey, ["childcare_fulltime_monthly", "intl_primary_school_annual"]);
  if (family.length)
    out.push({ q: `How much do childcare and schools cost in ${city}?`, a: answer(family) });

  const salary = byKey.get("median_gross_salary_annual");
  if (salary)
    out.push({
      q: `What is the average salary in ${city}?`,
      a: `Median gross earnings for full-time employees are ${money(salary)} ${per(salary.unit)}${cite(salary)}. The median is the middle salary, so half of full-time workers earn more and half earn less.`,
    });

  const wage = byKey.get("minimum_wage_hourly");
  if (wage) out.push({ q: `What is the minimum wage in ${city}?`, a: `The adult minimum wage is ${money(wage)} ${per(wage.unit)}${cite(wage)}.` });

  return out;
}

/** "Is rent cheaper in A or B?" and friends, from the items both cities measure the same way, converted at the latest rate. */
export function comparisonFaqs(a: CityFigures, b: CityFigures, rates: Rate[]): Faq[] {
  const mb = new Map(b.figures.map((f) => [f.key, f]));
  const rows = a.figures
    .filter((f) => mb.has(f.key))
    .map((fa) => {
      const fb = mb.get(fa.key)!;
      const bInA = convert(fb.value, fb.currency, fa.currency, rates);
      return { key: fa.key, fa, fb, bInA };
    })
    .filter((r) => r.bInA !== null && r.fa.value > 0);
  if (rows.length < 4) return [];
  const out: Faq[] = [];
  const pct = (x: number) => `${Math.round(Math.abs(x) * 100)}%`;
  const say = (r: (typeof rows)[number]) => {
    const d = (r.bInA! - r.fa.value) / r.fa.value;
    const cmp = Math.abs(d) < 0.03 ? "about the same as" : d > 0 ? `${pct(d)} more than` : `${pct(d)} less than`;
    const conv = r.fb.currency === r.fa.currency ? "" : ` (about ${formatMoney(r.bInA!, r.fa.currency)})`;
    return `${r.fa.label}: ${b.name} ${formatMoney(r.fb.value, r.fb.currency)}${conv}, ${cmp} ${a.name} at ${formatMoney(r.fa.value, r.fa.currency)} ${r.fa.unit}.`;
  };

  // Salaries are income, not prices, so they stay out of the "which is cheaper" count.
  const prices = rows.filter((r) => r.fa.category !== "SALARIES");
  const cheaperA = prices.filter((r) => r.bInA! > r.fa.value * 1.03).length;
  const cheaperB = prices.filter((r) => r.bInA! < r.fa.value * 0.97).length;
  const same = prices.length - cheaperA - cheaperB;
  if (prices.length >= 4)
    out.push({
      q: `Is it cheaper to live in ${a.name} or ${b.name}?`,
      a: `Of the ${prices.length} prices both cities measure the same way, ${a.name} is cheaper on ${cheaperA} and ${b.name} is cheaper on ${cheaperB}${same ? `, and ${same} are within 3% of each other` : ""}. Which city works out cheaper for you depends most on rent, so compare the housing figures for the size of home you need.`,
    });

  const groups: { q: string; keys: string[] }[] = [
    { q: `Is rent cheaper in ${a.name} or ${b.name}?`, keys: ["rent_1bed_centre_monthly", "rent_1bed_outside_monthly", "rent_1bed_official_monthly", "rent_2bed_official_monthly", "rent_3bed_centre_monthly"] },
    { q: `Is public transport cheaper in ${a.name} or ${b.name}?`, keys: ["transit_monthly_pass", "transit_single_ticket"] },
    { q: `Are childcare and school fees cheaper in ${a.name} or ${b.name}?`, keys: ["childcare_fulltime_monthly", "intl_primary_school_annual"] },
    { q: `Are salaries higher in ${a.name} or ${b.name}?`, keys: ["median_gross_salary_annual", "minimum_wage_hourly"] },
  ];
  const byKey = new Map(rows.map((r) => [r.key, r]));
  for (const g of groups) {
    const hit = g.keys.map((k) => byKey.get(k)).filter((r): r is (typeof rows)[number] => !!r);
    if (hit.length) out.push({ q: g.q, a: hit.map(say).join(" ") });
  }
  return out;
}

/** FAQPage structured data for a list of questions. Only use it where the same questions are shown on the page. */
export function faqJsonLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
