import data from "@/content/clusters.json";

/** Short country names for labels on guide images and pins. */
const NAMES: Record<string, string> = {
  "united-states": "USA",
  canada: "Canada",
  "united-kingdom": "UK",
  "united-arab-emirates": "UAE",
  australia: "Australia",
  singapore: "Singapore",
  netherlands: "Netherlands",
  ireland: "Ireland",
  portugal: "Portugal",
  germany: "Germany",
};

/** Words in a guide's address that point to one country (cities included). */
const WORDS: [RegExp, string][] = [
  [/(^|-)(usa|us|american|americans|new-york|seattle|austin|san-francisco|401k|irs|ssn|hsa|green-card|h-1b|uscis|feie)(-|$)|state-income-tax|foreign-earned-income/, "united-states"],
  [/(^|-)(canada|canadian|toronto|vancouver|express-entry)(-|$)/, "canada"],
  [/(^|-)(uk|london|manchester|gp|statutory)(-|$)/, "united-kingdom"],
  [/(^|-)(uae|dubai|abu-dhabi|emirates|dewa)(-|$)/, "united-arab-emirates"],
  [/(^|-)(australia|sydney|melbourne|medicare)(-|$)/, "australia"],
  [/(^|-)(singapore|hdb|compass)(-|$)/, "singapore"],
  [/(^|-)(netherlands|amsterdam|dutch)(-|$)/, "netherlands"],
  [/(^|-)(ireland|dublin|irish)(-|$)/, "ireland"],
  [/(^|-)(portugal|lisbon)(-|$)/, "portugal"],
  [/(^|-)(germany|german|berlin|munich|deutschlandticket)(-|$)/, "germany"],
];

type Raw = { kind?: string; countries?: string[]; stages: { articles: string[] }[] };
const destinations = (data as { clusters: Raw[] }).clusters.filter((c) => c.kind === "destination");

/**
 * The one country a guide is about, or null for guides that cover several countries or none.
 * The country journey a guide belongs to decides first; otherwise the place names in its address.
 * Takes a guide path such as "/housing/renting-in-dubai-guide/" or "housing/renting-in-dubai-guide".
 */
export function guideCountry(path: string): string | null {
  const ref = path.replace(/^\/|\/$/g, "");
  const slug = ref.split("/").pop() ?? "";
  const fromJourneys = new Set(destinations.filter((c) => c.stages.some((s) => s.articles.includes(ref))).flatMap((c) => c.countries ?? []));
  let pick = fromJourneys.size === 1 ? [...fromJourneys][0] : null;
  if (!pick) {
    // A guide about moving from one country to another (moving-uk-to-canada) is about where you're going.
    const to = (slug.startsWith("moving-") && slug.match(/-to-([a-z-]+)$/)?.[1]) || slug;
    const hits = new Set(WORDS.filter(([re]) => re.test(to)).map(([, c]) => c));
    // In a multi-country journey (Europe), the place in the address narrows it down.
    const narrowed = fromJourneys.size > 1 ? [...hits].filter((h) => fromJourneys.has(h)) : [...hits];
    pick = narrowed.length === 1 ? narrowed[0] : null;
  }
  return pick ? (NAMES[pick] ?? null) : null;
}
