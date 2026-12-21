import type { Pillar } from "@prisma/client";
import data from "@/content/roadmap.json";
import { pillarInfo } from "@/lib/site";

export type RoadmapItem = {
  n: number;
  wave: 1 | 2 | 3;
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
};

export const ROADMAP = data as RoadmapItem[];

export const WAVES: { wave: 1 | 2 | 3; title: string; detail: string }[] = [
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
