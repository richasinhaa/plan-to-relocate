export type CityGuide = { overview?: string; neighbourhoods?: string; transport?: string; climate?: string; pros?: string; cons?: string };
export type Snapshot = Record<string, string>;
export type OfficialLink = { label: string; url: string };

export const CITY_GUIDE_SECTIONS: { key: keyof CityGuide; title: string }[] = [
  { key: "overview", title: "Overview" },
  { key: "neighbourhoods", title: "Neighbourhoods" },
  { key: "transport", title: "Getting around" },
  { key: "climate", title: "Climate" },
  { key: "pros", title: "What people like" },
  { key: "cons", title: "What to consider" },
];

export function asGuide(v: unknown): CityGuide {
  return v && typeof v === "object" ? (v as CityGuide) : {};
}
export function asSnapshot(v: unknown): Snapshot {
  return v && typeof v === "object" ? (v as Snapshot) : {};
}
export function asLinks(v: unknown): OfficialLink[] {
  return Array.isArray(v) ? (v as OfficialLink[]).filter((l) => l && l.url && l.label) : [];
}
