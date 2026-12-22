import { convert, type Rate } from "./currency";

export type Figure = {
  key: string;
  label: string;
  category: string;
  unit: string;
  value: number;
  currency: string;
  sourceName?: string;
  sourceUrl?: string;
  referencePeriod?: string;
  method?: string | null;
  /** Approximate editorial estimate, not an official figure. */
  estimate?: boolean;
};
export type CompareRow = {
  key: string;
  label: string;
  category: string;
  unit: string;
  a: number | null;
  b: number | null;
  /** (b - a) / a, in the display currency; null when either side is missing or a is 0. */
  diff: number | null;
};

/** Side-by-side rows for items both cities measure, converted to one display currency. */
export function compareCities(a: Figure[], b: Figure[], displayCurrency: string, rates: Rate[]): CompareRow[] {
  const keys = new Map<string, Figure>();
  for (const f of [...a, ...b]) if (!keys.has(f.key)) keys.set(f.key, f);
  const byKey = (list: Figure[]) => new Map(list.map((f) => [f.key, f]));
  const ma = byKey(a);
  const mb = byKey(b);
  const rows: CompareRow[] = [];
  for (const [key, def] of keys) {
    const fa = ma.get(key);
    const fb = mb.get(key);
    const va = fa ? convert(fa.value, fa.currency, displayCurrency, rates) : null;
    const vb = fb ? convert(fb.value, fb.currency, displayCurrency, rates) : null;
    const diff = va !== null && vb !== null && va !== 0 ? (vb - va) / va : null;
    rows.push({ key, label: def.label, category: def.category, unit: def.unit, a: va, b: vb, diff });
  }
  return rows.sort((x, y) => x.category.localeCompare(y.category) || x.label.localeCompare(y.label));
}
