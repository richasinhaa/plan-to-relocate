// Checks the content plan: one keyword → one URL across the roadmap and the guide-series hubs, every article a series lists
// exists in the roadmap, and every article belongs to at least one series. Run: node scripts/check-clusters.mjs
import { readFileSync } from "node:fs";
const road = JSON.parse(readFileSync("src/content/roadmap.json", "utf8"));
const { clusters } = JSON.parse(readFileSync("src/content/clusters.json", "utf8"));
const P = { RELOCATION: "relocation", COST_OF_LIVING: "cost-of-living", HOUSING: "housing", MONEY: "money", LIFESTYLE: "lifestyle", CAREER: "career", EDUCATION: "education", WHERE_TO_LIVE: "where-to-live" };
const errors = [];
const owner = new Map();
const claim = (kw, url) => {
  const k = kw.trim().toLowerCase();
  if (owner.has(k) && owner.get(k) !== url) errors.push(`"${k}" is targeted by ${owner.get(k)} and ${url}`);
  owner.set(k, url);
};
const refs = new Set();
for (const r of road) {
  const url = `/${P[r.pillar]}/${r.slug}/`;
  if (refs.has(url)) errors.push(`duplicate article ${url}`);
  refs.add(url);
  claim(r.keyword, url);
}
for (const r of road) for (const s of r.secondary ?? []) if (owner.has(s.toLowerCase()) && owner.get(s.toLowerCase()) !== `/${P[r.pillar]}/${r.slug}/`) errors.push(`secondary "${s}" of ${r.slug} is another page's main keyword`);
for (const c of clusters) {
  claim(c.keyword, `/guides/${c.slug}/`);
  for (const s of c.stages) for (const a of s.articles) if (!refs.has(`/${a}/`)) errors.push(`${c.slug} lists ${a}, which is not in the roadmap`);
}
// The site is organised as journeys: every article must belong to at least one guide series.
const inSeries = new Set(clusters.flatMap((c) => c.stages.flatMap((s) => s.articles.map((a) => `/${a}/`))));
for (const url of refs) if (!inSeries.has(url)) errors.push(`${url} is not in any guide series`);
for (const c of clusters) for (const s of c.stages) if (new Set(s.articles).size !== s.articles.length) errors.push(`${c.slug} lists an article twice in "${s.name}"`);
for (const c of clusters) for (const s of c.stages) if (!["decide", "before", "arrive", "settle"].includes(s.when)) errors.push(`${c.slug} step "${s.name}" needs "when": decide, before, arrive or settle`);
// Every "help" token must resolve to something (see src/lib/journey-help.ts).
const magnets = new Set([...readFileSync("src/lib/magnets.ts", "utf8").matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]));
const cats = new Set([...readFileSync("src/lib/services.ts", "utf8").matchAll(/key: "([A-Z_]+)", label/g)].map((m) => m[1]));
for (const c of clusters)
  for (const s of c.stages)
    for (const h of s.help ?? []) {
      const [t, a] = h.split(":");
      const ok = ["budget", "salary", "compare", "planner", "get-help"].includes(t) && !a ? true : t === "checklist" ? magnets.has(a) : t === "service" ? cats.has(a) : false;
      if (!ok) errors.push(`${c.slug} step "${s.name}" has unknown help "${h}"`);
    }
console.log(`${road.length} articles, ${clusters.length} series, ${owner.size} keywords`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("OK: every keyword has one URL");
