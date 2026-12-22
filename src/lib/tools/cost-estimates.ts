import data from "@/content/cost-estimates.json";
import type { Figure } from "./city-compare";

type Definition = { key: string; label: string; category: string; unit: string };
type Estimates = { asOf: string; cities: Record<string, { currency: string; values: Record<string, number> }> };
const EST = data as Estimates;

export const ESTIMATES_AS_OF = EST.asOf;

/** The verified figures, plus an approximate estimate for every defined item the city has no verified figure for. */
export function withEstimates(citySlug: string, verified: Figure[], definitions: Definition[]): Figure[] {
  const city = EST.cities[citySlug];
  if (!city) return verified;
  const have = new Set(verified.map((f) => f.key));
  const extra: Figure[] = [];
  for (const d of definitions) {
    const value = city.values[d.key];
    if (have.has(d.key) || value === undefined) continue;
    extra.push({ key: d.key, label: d.label, category: d.category, unit: d.unit, value, currency: city.currency, estimate: true });
  }
  return [...verified, ...extra];
}
