import data from "@/content/tool-data/quiz.json";
import { QUESTIONS, type Answers } from "./quiz-questions";

type Line = [number, string | null, string | null];
type Country = {
  name: string; the: string; journey: string; priceLevel: number; unemployment: number; homicide: number; homicideYear: number; topTax: number; utc: number;
  climate: { city: string; cold: number; coldMonth: string; warm: number; warmMonth: string; rainDays: number; sun: number | null };
  health: Line; schools: Line; settle: Line; english: number; englishLine: string | null; englishWatch: string | null;
  search: [number, string | null]; remote: [number, string | null]; self: [number, string | null]; eu: boolean;
};
const COUNTRIES = data.countries as unknown as Record<string, Country>;
export const QUIZ_CHECKED_ON = data.checkedOn;

export type Ranked = { slug: string; name: string; score: number; good: string[]; watch: string[]; href: string; cta: string };

const ORIGIN_UTC: Record<string, number | null> = { india: 5.5, us: -5, canada: -5, uk: 0, eu: 1, other: null };

/** Accepts only known answers: anything else is dropped. Returns null if a question is unanswered. */
export function cleanAnswers(raw: string): Answers | null {
  let a: Record<string, unknown>;
  try {
    a = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  const out: Answers = {};
  for (const q of QUESTIONS) {
    const ok = new Set(q.options.map((o) => o.value));
    const v = a?.[q.id];
    if (q.multi) {
      const list = Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok.has(x)))].slice(0, q.multi) : [];
      if (!list.length) return null;
      out[q.id] = list;
    } else {
      if (typeof v !== "string" || !ok.has(v)) return null;
      out[q.id] = v;
    }
  }
  return out;
}

const range = (vals: number[]) => [Math.min(...vals), Math.max(...vals)] as const;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const all = Object.values(COUNTRIES);
const [pMin, pMax] = range(all.map((c) => c.priceLevel));
const [uMin, uMax] = range(all.map((c) => c.unemployment));
const [hMin, hMax] = range(all.map((c) => Math.log(c.homicide)));
const [tMin, tMax] = range(all.map((c) => c.topTax));
const [rMin, rMax] = range(all.map((c) => c.climate.rainDays));
const priceRank = (c: Country) => [...all].sort((a, b) => a.priceLevel - b.priceLevel).indexOf(c) + 1;
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Ranks the ten countries for a set of answers: a weighted average of how each country does on what matters to the reader. */
export function rankCountries(a: Answers): Ranked[] {
  const pr = new Set((a.priorities as string[] | undefined) ?? []);
  const w = (base: number, key?: string) => base + (key && pr.has(key) ? 2.5 : 0);
  const from = (a.from as string) ?? "other";
  const home = ORIGIN_UTC[from] ?? null;

  const ranked = Object.entries(COUNTRIES).map(([slug, c]) => {
    const dims: { weight: number; score: number; good?: string | null; watch?: string | null }[] = [];
    const add = (weight: number, score: number, good?: string | null, watch?: string | null) => weight > 0 && dims.push({ weight, score: clamp(score), good, watch });

    // Cost of living: World Bank price level (2021), lower is better.
    const cost = (pMax - c.priceLevel) / (pMax - pMin);
    const rank = priceRank(c);
    add(w({ tight: 3, medium: 1.5, flexible: 0.4 }[a.budget as string] ?? 1, "cost"), cost,
      rank <= 3 ? `Among the lowest prices of the ten: ${rank === 1 ? "the lowest" : `#${rank}`} on the World Bank price level index (2021)` : null,
      rank >= 8 ? `One of the most expensive of the ten (#${rank} of 10 on the World Bank price level index, 2021)` : null);

    // Jobs: ILO unemployment rate (2025).
    const jobs = (uMax - c.unemployment) / (uMax - uMin);
    add(w(a.work === "none" ? 0.2 : 1, "jobs"), jobs, c.unemployment <= 4 ? `Low unemployment: ${fmt(c.unemployment)}% (ILO, 2025)` : null, c.unemployment >= 6 ? `Unemployment is ${fmt(c.unemployment)}% (ILO, 2025)` : null);

    // Safety: UNODC homicide rate, on a log scale.
    const safety = (hMax - Math.log(c.homicide)) / (hMax - hMin);
    add(w(1, "safety"), safety, c.homicide < 1 ? `Very low homicide rate: ${c.homicide} per 100,000 (UNODC, ${c.homicideYear})` : null, c.homicide > 3 ? `Higher homicide rate than the others: ${c.homicide} per 100,000 (UNODC, ${c.homicideYear})` : null);

    // Tax: top personal income tax rate.
    const tax = (tMax - c.topTax) / (tMax - tMin);
    add(w(0.6, "pay"), tax, c.topTax === 0 ? "No personal income tax on salaries" : c.topTax < 30 ? `Low income tax: the top rate is ${fmt(c.topTax)}%` : null, c.topTax >= 50 ? `High top income tax rate: ${fmt(c.topTax)}% (OECD, 2025)` : null);

    // Healthcare and schools.
    add(w(1, "health"), c.health[0], c.health[1], c.health[2]);
    if (a.household === "kids") add(3, c.schools[0], c.schools[1], c.schools[2]);

    // Settling for good.
    add(w({ forever: 3, years: 1, short: 0.2 }[a.stay as string] ?? 1, "settle"), c.settle[0], c.settle[1], c.settle[2]);

    // Language.
    add({ english: 3.5, learn: 0.4, any: 0 }[a.language as string] ?? 1, c.english, c.englishLine, a.language === "english" ? c.englishWatch : null);

    // Climate, from the main city's 1991–2020 normals.
    const cl = c.climate;
    const climateLine = `${cl.city}: ${fmt(cl.cold)}°C in ${cl.coldMonth}, ${fmt(cl.warm)}°C in ${cl.warmMonth} on average`;
    const hot = clamp((cl.cold - 0) / 25);
    const warm = clamp(cl.cold / 12) * (cl.warm > 30 ? 0.55 : 1);
    const seasons = clamp((cl.warm - cl.cold) / 22) * (cl.cold > 15 ? 0.2 : 1);
    const climate = { hot, warm, seasons, any: 0.5 }[a.climate as string] ?? 0.5;
    add(a.climate === "any" ? 0 : 2, climate, climate >= 0.7 ? climateLine : null, climate <= 0.3 ? climateLine : null);
    const sunny = cl.sun ? clamp((cl.sun - 1600) / 2000) : (rMax - cl.rainDays) / (rMax - rMin);
    if (pr.has("sun")) add(2.5, sunny, sunny >= 0.6 ? (cl.sun ? `About ${Math.round(cl.sun).toLocaleString("en-US")} hours of sunshine a year in ${cl.city}` : `Only ${Math.round(cl.rainDays)} rainy days a year in ${cl.city}`) : null, sunny <= 0.3 ? `${Math.round(cl.rainDays)} days with rain a year in ${cl.city}` : null);

    // Time difference from home.
    if (home !== null) {
      const diff = Math.abs(c.utc - home);
      const gap = Math.min(diff, 24 - diff);
      const label = gap === 0 ? "Same time zone as home" : `${fmt(gap)} hour${gap === 1 ? "" : "s"} from home`;
      add(w(0.5, "near"), 1 - gap / 12, gap <= 3 ? label : null, gap >= 8 ? `${label}, which makes calls with family harder` : null);
    }

    // How you'll work there: routes that fit, from the official visa research.
    const eu = from === "eu" && c.eu;
    if (eu) add(3, 1, "As an EU citizen you can live and work here without a visa");
    else if (a.work === "search") add(3, c.search[0], c.search[1], c.search[0] <= 0.2 ? "Work visas here almost always need a job offer first" : null);
    else if (a.work === "remote") add(3, c.remote[0], c.remote[1], c.remote[0] <= 0.2 ? "No visa for remote workers: you'd need a local job or another route" : null);
    else if (a.work === "self") add(2.5, c.self[0], c.self[1]);

    const total = dims.reduce((s, d) => s + d.weight, 0);
    const score = dims.reduce((s, d) => s + d.weight * d.score, 0) / total;
    const byWeight = [...dims].sort((x, y) => y.weight - x.weight);
    return {
      slug, name: c.name, score: Math.round(score * 100),
      good: byWeight.filter((d) => d.good && d.score >= 0.55).map((d) => d.good!),
      watch: byWeight.filter((d) => d.watch && d.score < 0.55).map((d) => d.watch!),
      href: `/guides/${c.journey}/`,
      cta: c.journey === "moving-to-europe" ? `Moving to Europe journey (${c.name})` : `Moving to ${c.the} journey`,
    };
  });
  return ranked.sort((x, y) => y.score - x.score);
}
