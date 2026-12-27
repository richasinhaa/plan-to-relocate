import data from "@/content/tool-data/shipping.json";

/**
 * Shipping belongings abroad: the size of the load, which container it fits, what each mover's quote really
 * costs, and the customs relief at the destination. No freight prices are built in: they change by route and
 * week, so the reader enters the quotes they get.
 */

export type Customs = { relief: string; conditions: string[]; forms: string[]; excluded: string[]; car: string | null; biosecurity: string | null; src: string };
export const CUSTOMS = data.customs as Record<string, Customs>;
export const SHIP_SOURCES = data.sources;
export const SHIP_CHECKED_ON = data.checkedOn;

export const DESTINATIONS: { slug: string; name: string; eu?: boolean }[] = [
  { slug: "united-states", name: "United States" }, { slug: "canada", name: "Canada" }, { slug: "united-kingdom", name: "United Kingdom" },
  { slug: "ireland", name: "Ireland", eu: true }, { slug: "netherlands", name: "Netherlands", eu: true }, { slug: "germany", name: "Germany", eu: true },
  { slug: "portugal", name: "Portugal", eu: true }, { slug: "australia", name: "Australia" }, { slug: "singapore", name: "Singapore" },
  { slug: "united-arab-emirates", name: "United Arab Emirates" },
];

/** US Department of Defense planning estimate: "Each room potentially has enough items to roughly equal 1,000 pounds." */
export const LB_PER_ROOM = data.poundsPerRoom;
export const LB_TO_KG = 0.45359237;
export const FT3_TO_M3 = 0.0283168466;

export const CONTAINERS = [
  { id: "20ft", name: "20 ft container", ...data.containers["20ft"] },
  { id: "40ft", name: "40 ft container", ...data.containers["40ft"] },
  { id: "40hc", name: "40 ft high cube", ...data.containers["40ftHighCube"] },
];

/** Estimated weight of a household's belongings from its furnished rooms, in kg. */
export const roomsWeightKg = (rooms: number) => Math.max(0, rooms) * LB_PER_ROOM * LB_TO_KG;

export type Fit = { id: string; name: string; capacityM3: number; fill: number; fits: boolean };
/** How full each container size would be. A load fills no container completely, so anything above 85% gets a warning in the UI. */
export function containerFit(volumeM3: number): Fit[] {
  return CONTAINERS.map((c) => ({ id: c.id, name: c.name, capacityM3: c.capacityM3, fill: volumeM3 / c.capacityM3, fits: volumeM3 <= c.capacityM3 }));
}
/** The smallest container the load fits comfortably in (85% or less), or null when it needs more than one. */
export function bestContainer(volumeM3: number): Fit | null {
  return containerFit(volumeM3).find((f) => f.fill <= 0.85) ?? null;
}

export type Quote = { name: string; freight: number; destination: number; insurancePct: number; storage: number; other: number };
export type QuoteResult = Quote & { insurance: number; total: number; perM3: number | null };
/** Totals each quote: freight + destination charges + insurance (a % of the declared value) + storage + anything else. */
export function compareQuotes(quotes: Quote[], declaredValue: number, volumeM3: number): QuoteResult[] {
  return quotes
    .filter((q) => q.freight > 0)
    .map((q) => {
      const insurance = (Math.max(0, q.insurancePct) / 100) * Math.max(0, declaredValue);
      const total = q.freight + q.destination + insurance + q.storage + q.other;
      return { ...q, insurance, total, perM3: volumeM3 > 0 ? total / volumeM3 : null };
    });
}
