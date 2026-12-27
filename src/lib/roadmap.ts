import type { Pillar } from "@prisma/client";
import data from "@/content/roadmap.json";
import { pillarInfo } from "@/lib/site";

export type RoadmapItem = {
  n: number;
  wave: number;
  pillar: Pillar;
  title: string;
  slug: string;
  keyword: string;
  market: string;
  intent: string;
  immigration: boolean;
  angle: string;
  sources: string[];
  links: string[];
  secondary?: string[];
  research?: string;
};

export const ROADMAP = data as RoadmapItem[];

export const WAVES: { wave: number; title: string; detail: string }[] = [
  { wave: 11, title: "Wave 11: Full country journeys", detail: "Fills every country journey stage: USA schools, Canada, UK, Germany, Netherlands, Ireland, Portugal, UAE, Australia and Singapore." },
  { wave: 5, title: "Wave 5: Moving to the USA (next)", detail: "Fills the US newcomer series: checklist, bank account, credit, driver's license, first tax year, Seattle and New York costs." },
  { wave: 6, title: "Wave 6: US city salaries and Americans moving abroad", detail: "San Francisco, Austin and New York family budgets, plus the Americans moving abroad series." },
  { wave: 7, title: "Wave 7: Newcomer to Canada", detail: "India to Canada, credit, newcomer bank accounts, Toronto student costs." },
  { wave: 8, title: "Wave 8: Moving to Dubai", detail: "India to Dubai with family; completes the UAE series with the wave 2 and 3 UAE guides." },
  { wave: 4, title: "Wave 4: USA starter set", detail: "First US guides (written)." },
  { wave: 1, title: "Wave 1: AdSense application", detail: "40 articles across Cost of Living, Housing and Relocation, so three sections pass the 8-article rule." },
  { wave: 2, title: "Wave 2: Career and Money", detail: "30 articles: opens Career and Money and completes salary guides for all 12 launch cities." },
  { wave: 3, title: "Wave 3: Family, Lifestyle, Where to Live", detail: "30 articles: opens the remaining three sections and adds four more moving corridors." },
];

export function articlePath(i: Pick<RoadmapItem, "pillar" | "slug">): string {
  return `/${pillarInfo(i.pillar).slug}/${i.slug}/`;
}

/** The internal writing brief stored on the draft article. */
export function briefMarkdown(i: RoadmapItem): string {
  return [
    `Roadmap #${i.n} · wave ${i.wave} · market ${i.market} · intent ${i.intent}`,
    `Primary keyword: "${i.keyword}" (search demand to be validated in Keyword Planner)`,
    ...(i.secondary?.length ? [`Secondary phrasings (real Google suggestions, cover them naturally): ${i.secondary.join("; ")}`] : []),
    "",
    `ANGLE: ${i.angle}`,
    "",
    "SOURCES TO USE (official first; add each one to Sources with the date you checked it):",
    ...i.sources.map((s) => `- ${s}`),
    "",
    "LINK TO (at least 3 internal links; only link pages that are published):",
    ...i.links.map((l) => `- ${l}`),
    "",
    "STRUCTURE: key takeaways (3–5 bullets) → sections with ## headings → worked example with real, dated figures → FAQs → sources.",
    "RULES: 700+ words of original writing; no invented figures; every number has a source and date; general information, not financial, tax, legal or immigration advice.",
    ...(i.immigration ? ["IMMIGRATION: summarise and link to the official page; tick 'Contains immigration information' (1-month review cycle)."] : []),
  ].join("\n");
}
