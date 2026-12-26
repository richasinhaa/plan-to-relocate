import data from "@/content/tool-data/renting.json";

export type Place = (typeof data.places)[number];
export const PLACES = data.places as Place[];
export const RENT_SOURCES = data.sources as { id: string; title: string; publisher: string; url: string; accessedOn: string }[];
export const RENT_CHECKED_ON = data.checkedOn;

export type RentInput = {
  place: string;
  income: number; // per incomePeriod
  incomePeriod: "month" | "year";
  incomeBasis: "gross" | "net";
  rent: number; // monthly; 0 = not chosen yet
  utilities: number; // monthly
  deposit: number; // in the place's unit (weeks or months)
  cheques: number; // UAE: rent paid in this many cheques a year
};

const WEEKS_PER_MONTH = 52 / 12;

/** The deposit unit the law uses in a place: weeks (England, NSW) or months (everywhere else). */
export const depositUnit = (p: Place) => (p.deposit.max && "weeks" in p.deposit.max ? "weeks" : "months");

/** The legal cap in the place's unit for this rent, or null where the law sets none. */
export function depositCap(p: Place, monthlyRent: number): number | null {
  const m = p.deposit.max as { months?: number; weeks?: number } | null;
  if (!m) return null;
  const high = p.deposit.high as { annualFrom: number; weeks: number } | null;
  if (high && monthlyRent * 12 >= high.annualFrom) return high.weeks;
  if (p.id === "au-vic" && (monthlyRent * 12) / 52 > 900) return null; // no cap above A$900 a week
  return m.weeks ?? m.months ?? null;
}

/** Starting value for "deposit asked": the legal maximum, else usual practice where an official source states it, else 1 month. */
export function defaultDeposit(p: Place, monthlyRent = 0): number {
  const cap = depositCap(p, monthlyRent);
  if (cap !== null) return cap;
  const u = p.deposit.usual as { months: number } | null;
  return u?.months ?? 1;
}

export type RentResult = {
  monthlyIncome: number;
  benchmarkPct: number | null;
  benchmarkSevere: number | null;
  basisMatches: boolean;
  maxHousing: number | null; // housing budget at the benchmark (rent + utilities)
  maxRent: number | null;
  share: number | null; // (rent + utilities) / income, as %
  status: "under" | "over" | "severe" | null;
  monthlyFees: number;
  monthlyTotal: number;
  depositAmount: number;
  depositCap: number | null;
  overCap: boolean;
  firstRent: number; // rent paid at the start (first month, first cheque, or the legal advance)
  extras: { label: string; amount: number }[];
  upfront: number;
};

export function calculateRent(i: RentInput): RentResult | null {
  const p = PLACES.find((x) => x.id === i.place);
  if (!p || !(i.income > 0)) return null;
  const monthlyIncome = i.incomePeriod === "year" ? i.income / 12 : i.income;
  const b = p.benchmark as { pct: number; income: string; severe?: number } | null;
  const benchmarkPct = b?.pct ?? null;
  const basisMatches = !b || b.income === i.incomeBasis;
  const maxHousing = benchmarkPct === null ? null : (monthlyIncome * benchmarkPct) / 100;
  const maxRent = maxHousing === null ? null : Math.max(0, maxHousing - (i.utilities || 0));

  const rent = i.rent > 0 ? i.rent : 0;
  const annual = rent * 12;
  const monthlyFees = (p.fees.monthly as { pctAnnual: number }[]).reduce((s, f) => s + (annual * f.pctAnnual) / 100 / 12, 0);
  const housing = rent + (i.utilities || 0) + monthlyFees;
  const share = rent ? (housing / monthlyIncome) * 100 : null;
  const status = share === null || benchmarkPct === null ? null : b?.severe && share > b.severe ? "severe" : share > benchmarkPct ? "over" : "under";

  const unit = depositUnit(p);
  const perUnit = unit === "weeks" ? rent / WEEKS_PER_MONTH : rent;
  const depositAmount = (i.deposit || 0) * perUnit;
  const cap = depositCap(p, rent);
  const overCap = cap !== null && (i.deposit || 0) > cap + 1e-9;

  let firstRent = rent;
  if (p.start.cheques) firstRent = annual / Math.max(1, i.cheques || 1);
  else if (p.start.rentWeeks) firstRent = p.start.rentWeeks * (rent / WEEKS_PER_MONTH);
  else if (p.start.rentMonths) firstRent = p.start.rentMonths * rent;

  const extras = (p.fees.extras as { label: string; fixed?: number; pctAnnual?: number }[]).map((e) => ({ label: e.label, amount: e.fixed ?? (annual * (e.pctAnnual ?? 0)) / 100 }));
  const upfront = rent ? firstRent + depositAmount + extras.reduce((s, e) => s + e.amount, 0) : 0;

  return {
    monthlyIncome, benchmarkPct, benchmarkSevere: b?.severe ?? null, basisMatches, maxHousing, maxRent, share, status,
    monthlyFees, monthlyTotal: housing, depositAmount, depositCap: cap, overCap, firstRent, extras, upfront,
  };
}
