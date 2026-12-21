// Regenerates docs/phase-4-content-roadmap.md from src/content/roadmap.json (the single source of truth).
import { readFileSync, writeFileSync } from "node:fs";
const rows = JSON.parse(readFileSync(new URL("../src/content/roadmap.json", import.meta.url)));
const SLUG = { WHERE_TO_LIVE: "where-to-live", COST_OF_LIVING: "cost-of-living", RELOCATION: "relocation", HOUSING: "housing", CAREER: "career", MONEY: "money", EDUCATION: "education", LIFESTYLE: "lifestyle" };
const NAME = { WHERE_TO_LIVE: "Where to Live", COST_OF_LIVING: "Cost of Living", RELOCATION: "Relocation", HOUSING: "Housing", CAREER: "Career", MONEY: "Money", EDUCATION: "Education & Family", LIFESTYLE: "Lifestyle" };
const WAVES = {
  1: "Wave 1 — AdSense application (40 articles). Opens Cost of Living, Housing and Relocation; each passes the 8-article rule.",
  2: "Wave 2 — Career and Money (30 articles). Completes salary guides for all 12 launch cities.",
  3: "Wave 3 — Family, Lifestyle, Where to Live (30 articles). Opens the last three sections; adds four more moving corridors.",
};
const count = (f) => rows.reduce((m, r) => ((m[f(r)] = (m[f(r)] ?? 0) + 1), m), {});
const bySection = count((r) => NAME[r.pillar]);
let md = `# Phase 4: Keyword map and the first 100 articles

**Status:** draft for approval · generated from \`src/content/roadmap.json\` (run \`node scripts/roadmap-doc.mjs\` after editing it).

## How this was built
- **No invented numbers.** Search volumes, keyword difficulty and CPC are not shown, because they can only come from your Keyword Planner / SEO-tool exports. Every keyword below is marked *to be validated*. Once exports arrive, reorder within each wave by demand; drop any keyword with no measurable demand.
- **One keyword, one URL.** Each primary keyword is unique across the list and does not compete with pages the site already owns:
  - "cost of living in {city}" belongs to \`/cities/{city}/cost-of-living/\` (data pages);
  - "living in / moving to {city}" belongs to \`/cities/{city}/\` (city guides);
  - "{city} vs {city}" belongs to \`/compare/{pair}/\`.
  Articles therefore target salary, budget, renting, process and decision questions.
- **Beachhead Option 1:** English-speaking movers (UK, US, Canada, Australia, Ireland) heading to the 12 launch cities.
- **Official sources first** for every article, listed per row. Immigration-related rows are flagged and move to a 1-month review cycle; they summarise and link to the official page rather than advise.
- **Internal links:** every article has at least three planned links to tools, city pages or other roadmap articles. Writers link only pages that are published at the time.

## In the admin
**Admin → Content roadmap** lists all 100 and creates draft articles per wave with the brief, primary keyword and immigration flag filled in. Publishing still requires 700+ words, sources, author, reviewer, meta tags and 3+ internal links.

## Totals
| Section | Articles |
|---|---|
${Object.entries(bySection).map(([k, v]) => `| ${k} | ${v} |`).join("\n")}
| **Total** | **${rows.length}** |

`;
for (const w of [1, 2, 3]) {
  md += `## ${WAVES[w]}\n\n| # | Title | URL | Primary keyword | Market | Notes |\n|---|---|---|---|---|---|\n`;
  for (const r of rows.filter((x) => x.wave === w)) {
    md += `| ${r.n} | ${r.title} | \`/${SLUG[r.pillar]}/${r.slug}/\` | ${r.keyword} | ${r.market} | ${r.immigration ? "Immigration (1-month review). " : ""}${r.intent === "informational" ? "" : r.intent} |\n`;
  }
  md += "\n";
}
md += `## Briefs\nThe angle, official sources and planned links for each article are in \`src/content/roadmap.json\` and appear in the admin on each draft.\n\n## Decisions requested\n1. Approve the list and wave order (or tell me what to drop or add).\n2. Share Keyword Planner / Trends exports when ready so I can reorder by demand.\n3. Confirm who writes and who fact-checks, so author and reviewer profiles can be added.\n`;
writeFileSync(new URL("../docs/phase-4-content-roadmap.md", import.meta.url), md);
console.log("wrote docs/phase-4-content-roadmap.md");
