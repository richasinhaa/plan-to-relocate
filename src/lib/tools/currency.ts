export type Rate = { base: string; quote: string; rate: number; asOf: string };

/**
 * Convert between currencies with the admin-maintained rate set.
 * Tries a direct rate, the inverse, then a cross via USD. Returns null when no
 * path exists, so the UI can say "rate not available" instead of guessing.
 */
export function convert(amount: number, from: string, to: string, rates: Rate[]): number | null {
  if (from === to) return amount;
  const r = rateFor(from, to, rates);
  return r === null ? null : amount * r;
}

export function rateFor(from: string, to: string, rates: Rate[]): number | null {
  if (from === to) return 1;
  const direct = rates.find((r) => r.base === from && r.quote === to);
  if (direct) return direct.rate;
  const inverse = rates.find((r) => r.base === to && r.quote === from);
  if (inverse && inverse.rate !== 0) return 1 / inverse.rate;
  if (from !== "USD" && to !== "USD") {
    const a = rateFor(from, "USD", rates.filter((r) => !(r.base === from && r.quote === to)));
    const b = rateFor("USD", to, rates.filter((r) => !(r.base === from && r.quote === to)));
    if (a !== null && b !== null) return a * b;
  }
  return null;
}

export const SUPPORTED_CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD", "AED", "SGD", "INR"] as const;
