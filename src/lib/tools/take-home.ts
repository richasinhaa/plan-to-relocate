import data from "@/content/tool-data/tax.json";

/**
 * Take-home pay after income tax and employee social contributions, for one employee on a regular salary.
 * Every rate and threshold below comes from the official sources listed in src/content/tool-data/tax.json
 * (checked December 2026). Scope: single, no dependants, one employer, standard allowances only.
 */

export type Line = { label: string; amount: number; note?: string };
export type TakeHome = { gross: number; lines: Line[]; deductions: number; net: number; effective: number; currency: string; notes: string[] };
export type Option = { value: string; label: string };
export type Extra = { id: string; label: string; options: Option[]; default: string; hint?: string };
export type TaxCountry = {
  slug: string;
  name: string;
  currency: string;
  year: string;
  regionLabel?: string;
  regions?: Option[];
  extras?: Extra[];
  /** How many salary payments a year are usual (Portugal pays 14). */
  payments?: number;
  calc: (gross: number, region: string, extra: Record<string, string>) => Omit<TakeHome, "gross" | "deductions" | "net" | "effective" | "currency">;
};

type Band = [from: number, rate: number];
/** Progressive tax: bands are [lower limit, rate], in order. */
export function bands(income: number, table: Band[]): number {
  let tax = 0;
  for (let i = 0; i < table.length; i++) {
    const [from, rate] = table[i];
    const to = table[i + 1]?.[0] ?? Infinity;
    if (income > from) tax += (Math.min(income, to) - from) * rate;
  }
  return tax;
}
const cents = (v: number) => Math.round(v * 100) / 100;
const pos = (v: number) => Math.max(0, v);

// ---------- United States, 2026 (IRS Rev. Proc. 2025-32 and Publication 15; state revenue departments) ----------
const US_FED: Band[] = [[0, 0.1], [12400, 0.12], [50400, 0.22], [105700, 0.24], [201775, 0.32], [256225, 0.35], [640600, 0.37]];
const CA: Band[] = [[0, 0.01], [11456, 0.02], [27157, 0.04], [42861, 0.06], [59498, 0.08], [75197, 0.093], [384109, 0.103], [460927, 0.113], [768213, 0.123]];
const NY: Band[] = [[0, 0.039], [8500, 0.044], [11700, 0.0515], [13900, 0.054], [80650, 0.059], [215400, 0.0685], [1077550, 0.0965], [5000000, 0.103], [25000000, 0.109]];
const NYC: Band[] = [[0, 0.03078], [12000, 0.03762], [25000, 0.03819], [50000, 0.03876]];
const NJ: Band[] = [[0, 0.014], [20000, 0.0175], [35000, 0.035], [40000, 0.05525], [75000, 0.0637], [500000, 0.0897], [1000000, 0.1075]];
const VA: Band[] = [[0, 0.02], [3000, 0.03], [5000, 0.05], [17000, 0.0575]];

/** New York State tax with the recapture ("tax benefit recapture") worksheets for single filers. */
function nyState(taxable: number, agi: number): number {
  const sched = bands(taxable, NY);
  if (agi > 25000000) return taxable * 0.109;
  if (agi > 5000000) return sched + 32786 + (32500 * Math.min(agi - 5000000, 50000)) / 50000;
  if (agi > 1077550) return sched + 2614 + (30172 * Math.min(agi - 1077550, 50000)) / 50000;
  if (taxable > 215400) return sched + 567 + (2047 * Math.min(agi - 215400, 50000)) / 50000;
  if (agi > 107650) return sched + (taxable * 0.059 - sched) * Math.min(1, Math.round(((agi - 107650) / 50000) * 10000) / 10000);
  return sched;
}

function usCalc(g: number, state: string) {
  const fedTaxable = pos(g - 16100);
  const ss = Math.min(g, 184500) * 0.062;
  const medicare = g * 0.0145 + pos(g - 200000) * 0.009;
  const lines: Line[] = [
    { label: "Federal income tax", amount: bands(fedTaxable, US_FED) },
    { label: "Social Security", amount: ss, note: "6.2% up to $184,500" },
    { label: "Medicare", amount: medicare, note: g > 200000 ? "1.45%, plus 0.9% above $200,000" : "1.45%" },
  ];
  const notes = ["Federal standard deduction ($16,100) applied; no 401(k), HSA or other pre-tax deductions."];
  switch (state) {
    case "CA":
      lines.push({ label: "California income tax", amount: pos(bands(pos(g - 5900), CA) - 158) + pos(g - 5900 - 1000000) * 0.01 });
      lines.push({ label: "California SDI", amount: g * 0.013, note: "1.3%, no wage cap" });
      break;
    case "NY":
    case "NYC": {
      const taxable = pos(g - 8000);
      lines.push({ label: "New York State income tax", amount: nyState(taxable, g) });
      if (state === "NYC") lines.push({ label: "New York City income tax", amount: bands(taxable, NYC) });
      notes.push("New York's disability and paid family leave deductions are small and not included.");
      break;
    }
    case "MA": {
      const taxable = pos(g - 4400 - Math.min(2000, ss + medicare));
      lines.push({ label: "Massachusetts income tax", amount: taxable * 0.05 + pos(taxable - 1107750) * 0.04 });
      notes.push("Massachusetts paid family and medical leave contribution not included.");
      break;
    }
    case "IL":
      lines.push({ label: "Illinois income tax", amount: pos(g - (g > 250000 ? 0 : 2925)) * 0.0495 });
      break;
    case "NJ":
      lines.push({ label: "New Jersey income tax", amount: bands(pos(g - 1000), NJ) });
      notes.push("New Jersey's employee unemployment, disability and family leave contributions are not included.");
      break;
    case "VA":
      lines.push({ label: "Virginia income tax", amount: bands(pos(g - 8750 - 930), VA) });
      break;
    case "GA":
      lines.push({ label: "Georgia income tax", amount: pos(g - 15000) * 0.0499 });
      break;
    case "CO":
      lines.push({ label: "Colorado income tax", amount: fedTaxable * 0.044 });
      break;
    case "NC":
      lines.push({ label: "North Carolina income tax", amount: pos(g - 12750) * 0.0399 });
      break;
    case "WA":
      lines.push({ label: "WA Cares long-term care", amount: g * 0.0058, note: "0.58%" });
      lines.push({ label: "Paid family and medical leave", amount: Math.min(g, 184500) * 0.0113 * 0.7143, note: "Employee share of 1.13%" });
      break;
  }
  return { lines, notes };
}

// ---------- Canada, 2026 (CRA T4127 payroll formulas; provincial finance ministries). Quebec is not covered. ----------
const CA_FED: Band[] = [[0, 0.14], [58523, 0.205], [117045, 0.26], [181440, 0.29], [258482, 0.33]];
const PROV: Record<string, { name: string; bands: Band[]; rate: number; bpa: number }> = {
  ON: { name: "Ontario", bands: [[0, 0.0505], [53891, 0.0915], [107785, 0.1116], [150000, 0.1216], [220000, 0.1316]], rate: 0.0505, bpa: 12989 },
  BC: { name: "British Columbia", bands: [[0, 0.056], [50363, 0.077], [100728, 0.105], [115648, 0.1229], [140430, 0.147], [190405, 0.168], [265545, 0.205]], rate: 0.056, bpa: 13216 },
  AB: { name: "Alberta", bands: [[0, 0.08], [61200, 0.1], [154259, 0.12], [185111, 0.13], [246813, 0.14], [370220, 0.15]], rate: 0.08, bpa: 22769 },
};
const OHP: [over: number, base: number, rate: number, cap: number][] = [[200000, 750, 0.25, 900], [72000, 600, 0.25, 750], [48000, 450, 0.25, 600], [36000, 300, 0.06, 450], [20000, 0, 0.06, 300]];

function caCalc(g: number, prov: string) {
  const cpp = pos(Math.min(g, 74600) - 3500) * 0.0595;
  const cppBase = (cpp * 4.95) / 5.95;
  const cppEnh = cpp - cppBase;
  const cpp2 = pos(Math.min(g, 85000) - 74600) * 0.04;
  const ei = Math.min(g, 68900) * 0.0163;
  const taxable = pos(g - cppEnh - cpp2);
  const bpa = taxable <= 181440 ? 16452 : taxable >= 258482 ? 14829 : 16452 - ((taxable - 181440) * 1623) / 77042;
  const federal = pos(bands(taxable, CA_FED) - 0.14 * (bpa + Math.min(1501, g) + cppBase + ei));
  const p = PROV[prov] ?? PROV.ON;
  let provincial = pos(bands(taxable, p.bands) - p.rate * (p.bpa + cppBase + ei));
  if (prov === "ON") {
    const surtax = pos(provincial - 5818) * 0.2 + pos(provincial - 7446) * 0.36;
    const withSurtax = provincial + surtax;
    const reduction = Math.min(withSurtax, pos(2 * 300 - withSurtax));
    const lift = pos(875 - 0.05 * pos(taxable - 32500));
    const band = OHP.find(([over]) => taxable > over);
    const premium = band ? Math.min(band[3], band[1] + band[2] * (taxable - band[0])) : 0;
    provincial = pos(withSurtax - reduction - lift) + premium;
  } else if (prov === "BC") {
    provincial = pos(provincial - pos(690 - 0.0356 * pos(taxable - 25570)));
  }
  return {
    lines: [
      { label: "Federal income tax", amount: federal },
      { label: `${p.name} income tax`, amount: provincial, note: prov === "ON" ? "Includes the Ontario Health Premium" : undefined },
      { label: "Canada Pension Plan (CPP and CPP2)", amount: cpp + cpp2 },
      { label: "Employment Insurance", amount: ei },
    ],
    notes: ["Worked out on the annual tax-return basis with the basic personal amounts; payroll withholding during the year can differ slightly."],
  };
}

// ---------- United Kingdom, 2026/27 (HMRC rates and thresholds for employers) ----------
const RUK: Band[] = [[0, 0.2], [37700, 0.4], [125140, 0.45]];
const SCOT: Band[] = [[0, 0.19], [3967, 0.2], [16956, 0.21], [31092, 0.42], [62430, 0.45], [125140, 0.48]];
const LOANS: Record<string, [number, number, string]> = {
  plan1: [26900, 0.09, "Plan 1"], plan2: [29385, 0.09, "Plan 2"], plan4: [33795, 0.09, "Plan 4"], plan5: [25000, 0.09, "Plan 5"], pg: [21000, 0.06, "Postgraduate loan"],
};

function ukCalc(g: number, region: string, extra: Record<string, string>) {
  const pa = pos(12570 - Math.floor(pos(g - 100000) / 2));
  const taxable = pos(g - pa);
  const lines: Line[] = [
    { label: region === "scotland" ? "Income tax (Scottish rates)" : "Income tax", amount: bands(taxable, region === "scotland" ? SCOT : RUK), note: pa < 12570 ? `Personal allowance reduced to £${pa.toLocaleString("en-US")}` : undefined },
    { label: "National Insurance", amount: pos(Math.min(g, 50270) - 12570) * 0.08 + pos(g - 50270) * 0.02, note: "8%, then 2% above £50,270" },
  ];
  const loan = LOANS[extra.loan];
  if (loan) lines.push({ label: `Student loan (${loan[2]})`, amount: pos(g - loan[0]) * loan[1] });
  return { lines, notes: ["Tax code 1257L; pension contributions and salary sacrifice not included. Employer National Insurance doesn't come out of your pay."] };
}

// ---------- Ireland, 2026 (Revenue; Department of Social Protection) ----------
function ieCalc(g: number) {
  const tax = pos(0.2 * Math.min(g, 44000) + 0.4 * pos(g - 44000) - 4000);
  const usc = g <= 13000 ? 0 : bands(g, [[0, 0.005], [12012, 0.02], [28700, 0.03], [70044, 0.08]]);
  const week = g / 52;
  const prsiWeek = week <= 352 ? 0 : pos(week * 0.042375 - (week <= 424 ? pos(12 - (week - 352.01) / 6) : 0));
  return {
    lines: [
      { label: "Income tax (PAYE)", amount: tax, note: "After the personal and employee tax credits (€2,000 each)" },
      { label: "Universal Social Charge", amount: usc },
      { label: "PRSI", amount: prsiWeek * 52, note: "4.2% to September, 4.35% from October 2026" },
    ],
    notes: ["Single person with the standard credits; rent credit and other credits not included."],
  };
}

// ---------- Australia, 2026-27 (Income Tax Rates Act; Treasury) ----------
const AU: Band[] = [[0, 0], [18200, 0.15], [45000, 0.3], [135000, 0.37], [190000, 0.45]];
function auCalc(g: number) {
  const ti = pos(g - Math.min(1000, g));
  const lito = ti <= 37500 ? 700 : ti <= 45000 ? 700 - 0.05 * (ti - 37500) : ti <= 66667 ? 325 - 0.015 * (ti - 45000) : 0;
  const tax = pos(bands(ti, AU) - pos(lito));
  const medicare = ti <= 28011 ? 0 : ti <= 35013 ? 0.1 * (ti - 28011) : 0.02 * ti;
  return {
    lines: [
      { label: "Income tax", amount: tax, note: "After the low income tax offset and the new $1,000 work-expense deduction" },
      { label: "Medicare levy", amount: medicare, note: "2%" },
    ],
    notes: [
      "Australian resident for the full year, with private hospital cover (so no Medicare levy surcharge) and no study loan.",
      "Super (12%) is paid by your employer on top of your salary, not taken from it, unless your package says 'including super'.",
    ],
  };
}

// ---------- Germany, 2026 (BMF Lohnsteuer PAP 2026, tax class I; GKV and DRV contribution rates) ----------
function deTariff(x: number): number {
  x = Math.floor(x);
  if (x <= 12348) return 0;
  if (x <= 17799) { const y = (x - 12348) / 10000; return Math.floor((914.51 * y + 1400) * y); }
  if (x <= 69878) { const z = (x - 17799) / 10000; return Math.floor((173.1 * z + 2397) * z + 1034.87); }
  if (x <= 277825) return Math.floor(0.42 * x - 11135.63);
  return Math.floor(0.45 * x - 19470.38);
}
function deCalc(g: number, _r: string, extra: Record<string, string>) {
  const zusatz = 0.029;
  const pv = 0.024; // childless, aged 23 or over
  const rvBase = Math.min(g, 101400);
  const kvBase = Math.min(g, 69750);
  const rvPart = Math.floor(rvBase * 0.093 * 100) / 100;
  const kvPart = Math.floor(kvBase * (0.07 + zusatz / 2 + pv) * 100) / 100;
  const vsp = Math.max(Math.ceil(rvPart + kvPart), Math.ceil(rvPart + Math.min(rvBase * 0.013 + kvPart, 1900)));
  const lohnsteuer = deTariff(pos(g - 1230 - 36 - vsp));
  const soli = lohnsteuer > 20350 ? Math.floor(Math.min(0.055 * lohnsteuer, 0.119 * (lohnsteuer - 20350)) * 100) / 100 : 0;
  const church = extra.church === "8" ? 0.08 : extra.church === "9" ? 0.09 : 0;
  const lines: Line[] = [
    { label: "Income tax (Lohnsteuer)", amount: lohnsteuer },
    ...(soli ? [{ label: "Solidarity surcharge", amount: soli }] : []),
    ...(church ? [{ label: "Church tax", amount: cents(lohnsteuer * church), note: `${church * 100}% of income tax` }] : []),
    { label: "Pension insurance", amount: cents(rvBase * 0.093), note: "9.3% up to €101,400" },
    { label: "Unemployment insurance", amount: cents(rvBase * 0.013), note: "1.3% up to €101,400" },
    { label: "Health insurance", amount: cents(kvBase * (0.073 + zusatz / 2)), note: "7.3% plus half the average 2.9% extra rate, up to €69,750" },
    { label: "Long-term care insurance", amount: cents(kvBase * pv), note: "2.4% (rate without children), up to €69,750" },
  ];
  return { lines, notes: ["Tax class I (single), statutory health insurance, no children. Your health fund's extra rate may differ from the 2.9% average."] };
}

// ---------- Netherlands, 2026 (Belastingdienst box 1 rates and credits) ----------
function nlCalc(g: number, _r: string, extra: Record<string, string>) {
  let taxable = g;
  let free = 0;
  if (extra.ruling === "yes" && g * 0.7 > 48013) {
    free = Math.min(g * 0.3, 78600);
    taxable = g - free;
  }
  const bracket = bands(taxable, [[0, 0.3575], [38883, 0.3756], [78426, 0.495]]);
  const ahk = taxable <= 29736 ? 3115 : pos(3115 - 0.06398 * (taxable - 29736));
  const ak =
    taxable <= 11965 ? 0.08324 * taxable : taxable <= 25845 ? 996 + 0.31009 * (taxable - 11965) : taxable <= 45592 ? 5300 + 0.0195 * (taxable - 25845) : taxable <= 132920 ? pos(5685 - 0.0651 * (taxable - 45592)) : 0;
  const tax = pos(bracket - ahk - ak);
  return {
    lines: [{ label: "Income tax and national insurance", amount: tax, note: `After the general tax credit and labour tax credit${free ? `; ${"€" + Math.round(free).toLocaleString("en-US")} paid tax-free under the 30% ruling` : ""}` }],
    notes: [
      "Below state pension age; employee pension contributions (which vary by employer) are not included.",
      "Employee insurances are paid by the employer. You pay your own basic health insurance premium separately.",
      ...(extra.ruling === "yes" && !free ? ["The 30% ruling needs a taxable salary above €48,013 (2026), so it doesn't apply at this salary."] : []),
    ],
  };
}

// ---------- Portugal, 2026 (Código do IRS art. 68, as amended by Decreto-Lei 212/2026; Segurança Social) ----------
const PT: [from: number, rate: number, avgBelow: number][] = [
  [0, 0.122, 0], [8342, 0.152, 0.122], [12587, 0.207, 0.13212], [17838, 0.236, 0.15416], [23089, 0.306, 0.17277],
  [29397, 0.346, 0.20136], [43090, 0.431, 0.24732], [46566, 0.446, 0.26103], [86634, 0.48, 0.34658],
];
function ptCalc(g: number) {
  const ss = g * 0.11;
  const coletavel = pos(g - Math.max(4587.09, ss));
  const row = [...PT].reverse().find(([from]) => coletavel > from) ?? PT[0];
  let irs = row[0] * row[2] + (coletavel - row[0]) * row[1];
  irs = Math.min(irs, pos(g - 12880)); // the minimum income the law protects
  const solidarity = pos(Math.min(coletavel, 250000) - 80000) * 0.025 + pos(coletavel - 250000) * 0.05;
  return {
    lines: [
      { label: "Income tax (IRS)", amount: irs },
      ...(solidarity ? [{ label: "Solidarity surcharge", amount: solidarity }] : []),
      { label: "Social Security", amount: ss, note: "11%, no cap" },
    ],
    notes: [
      "Annual IRS for a single resident with no dependants, before deductions for health, education, housing and family expenses, which lower it further for most people.",
      "Salaries in Portugal are usually paid in 14 payments (two extra in summer and at Christmas).",
      "Special regimes (IRS Jovem for under-35s, IFICI for qualifying new residents) can cut the tax a lot and aren't included.",
    ],
  };
}

// ---------- Singapore, Year of Assessment 2027 (IRAS resident rates; CPF Board) ----------
const SG: Band[] = [[0, 0], [20000, 0.02], [30000, 0.035], [40000, 0.07], [80000, 0.115], [120000, 0.15], [160000, 0.18], [200000, 0.19], [240000, 0.195], [280000, 0.2], [320000, 0.22], [500000, 0.23], [1000000, 0.24]];
function sgCalc(g: number, _r: string, extra: Record<string, string>) {
  const cpf = extra.status === "citizen" ? Math.min(g, 96000) * 0.2 : 0;
  const tax = bands(pos(g - cpf - Math.min(1000, g)), SG);
  return {
    lines: [
      { label: "Income tax", amount: tax, note: "After the $1,000 earned income relief" },
      ...(cpf ? [{ label: "CPF (employee share)", amount: cpf, note: "20% of monthly pay up to $8,000" }] : []),
    ],
    notes: [
      "Tax resident (183 days or more in the year), under 55. Singapore taxes this year's pay next year.",
      extra.status === "citizen" ? "CPF goes into your own CPF accounts: it's savings you can use for housing, healthcare and retirement, not a tax." : "Employment Pass and other foreign workers don't pay into CPF.",
    ],
  };
}

export const COUNTRIES: TaxCountry[] = [
  {
    slug: "united-states", name: "United States", currency: "USD", year: "2026", regionLabel: "State",
    regions: [
      { value: "TX", label: "Texas (no state income tax)" }, { value: "FL", label: "Florida (no state income tax)" }, { value: "WA", label: "Washington" },
      { value: "CA", label: "California" }, { value: "NY", label: "New York State (outside NYC)" }, { value: "NYC", label: "New York City" },
      { value: "MA", label: "Massachusetts" }, { value: "IL", label: "Illinois" }, { value: "NJ", label: "New Jersey" }, { value: "VA", label: "Virginia" },
      { value: "GA", label: "Georgia" }, { value: "CO", label: "Colorado" }, { value: "NC", label: "North Carolina" },
    ],
    calc: (g, r) => usCalc(g, r),
  },
  {
    slug: "canada", name: "Canada", currency: "CAD", year: "2026", regionLabel: "Province",
    regions: [{ value: "ON", label: "Ontario" }, { value: "BC", label: "British Columbia" }, { value: "AB", label: "Alberta" }],
    calc: (g, r) => caCalc(g, r),
  },
  {
    slug: "united-kingdom", name: "United Kingdom", currency: "GBP", year: "2026/27", regionLabel: "Where you live",
    regions: [{ value: "ruk", label: "England, Wales or Northern Ireland" }, { value: "scotland", label: "Scotland" }],
    extras: [{ id: "loan", label: "Student loan", default: "none", options: [{ value: "none", label: "None" }, { value: "plan1", label: "Plan 1" }, { value: "plan2", label: "Plan 2" }, { value: "plan4", label: "Plan 4 (Scotland)" }, { value: "plan5", label: "Plan 5" }, { value: "pg", label: "Postgraduate loan" }] }],
    calc: ukCalc,
  },
  { slug: "ireland", name: "Ireland", currency: "EUR", year: "2026", calc: (g) => ieCalc(g) },
  { slug: "australia", name: "Australia", currency: "AUD", year: "2026-27", calc: (g) => auCalc(g) },
  {
    slug: "germany", name: "Germany", currency: "EUR", year: "2026",
    extras: [{ id: "church", label: "Church tax", default: "none", hint: "Only if you're a registered member of a church that levies it", options: [{ value: "none", label: "No" }, { value: "8", label: "Yes, Bavaria or Baden-Württemberg (8%)" }, { value: "9", label: "Yes, other states (9%)" }] }],
    calc: deCalc,
  },
  {
    slug: "netherlands", name: "Netherlands", currency: "EUR", year: "2026",
    extras: [{ id: "ruling", label: "30% ruling for skilled migrants", default: "no", hint: "Your employer applies for it; it lasts up to five years", options: [{ value: "no", label: "No" }, { value: "yes", label: "Yes" }] }],
    calc: nlCalc,
  },
  { slug: "portugal", name: "Portugal", currency: "EUR", year: "2026", payments: 14, calc: (g) => ptCalc(g) },
  {
    slug: "singapore", name: "Singapore", currency: "SGD", year: "2026 pay (YA2027)",
    extras: [{ id: "status", label: "Your status", default: "foreigner", options: [{ value: "foreigner", label: "Employment Pass or other foreigner" }, { value: "citizen", label: "Citizen or permanent resident" }] }],
    calc: sgCalc,
  },
  {
    slug: "united-arab-emirates", name: "United Arab Emirates", currency: "AED", year: "2026",
    calc: () => ({
      lines: [{ label: "Income tax", amount: 0, note: "The UAE doesn't tax individuals' salaries" }],
      notes: ["Expatriate employees pay no pension or social security contributions. Your employer owes an end-of-service gratuity when you leave, on top of your salary."],
    }),
  },
];

export const TAX_CHECKED_ON = data.checkedOn;
type Src = { title: string; publisher: string; url: string; accessedOn: string };
export const taxSources = (slug: string): Src[] => (data.countries as Record<string, { sources: Src[] }>)[slug]?.sources ?? [];

export function takeHome(slug: string, gross: number, region?: string, extra: Record<string, string> = {}): TakeHome | null {
  const c = COUNTRIES.find((x) => x.slug === slug);
  if (!c || !(gross > 0) || gross > 100_000_000) return null;
  const opts = Object.fromEntries((c.extras ?? []).map((e) => [e.id, e.options.some((o) => o.value === extra[e.id]) ? extra[e.id] : e.default]));
  const r = c.regions?.some((x) => x.value === region) ? region! : c.regions?.[0].value ?? "";
  const out = c.calc(gross, r, opts);
  const lines = out.lines.map((l) => ({ ...l, amount: cents(l.amount) }));
  const deductions = cents(lines.reduce((s, l) => s + l.amount, 0));
  return { gross, lines, deductions, net: cents(gross - deductions), effective: deductions / gross, currency: c.currency, notes: out.notes };
}
