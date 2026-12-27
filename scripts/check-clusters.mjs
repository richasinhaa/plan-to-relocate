// Checks the content plan: one keyword → one URL across the roadmap and the journey pages, every article a journey or
// topic series lists exists, and the rule that defines the site: no orphan articles. Every article belongs to at least
// one journey and at least one topic series. Country journeys all use the same 7 stages. Run: node scripts/check-clusters.mjs
import { readFileSync } from "node:fs";
const road = JSON.parse(readFileSync("src/content/roadmap.json", "utf8"));
const { clusters, standardStages, topics, folded } = JSON.parse(readFileSync("src/content/clusters.json", "utf8"));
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
const PHASES = ["decide", "before", "arrive", "settle"];
const known = (where, a) => { if (!refs.has(`/${a}/`)) errors.push(`${where} lists ${a}, which is not in the roadmap`); };
const twice = (where, list) => { if (new Set(list).size !== list.length) errors.push(`${where} lists an article twice`); };
for (const c of clusters) {
  claim(c.keyword, `/guides/${c.slug}/`);
  if (!["destination", "deciding", "origin"].includes(c.kind)) errors.push(`${c.slug} has unknown kind "${c.kind}"`);
  if (folded[c.slug]) errors.push(`${c.slug} is both a journey and folded into ${folded[c.slug]}`);
  if (c.kind === "destination") {
    const names = c.stages.map((s) => s.name).join(" | ");
    const want = standardStages.map((s) => s.name).join(" | ");
    if (names !== want) errors.push(`${c.slug} must use the 7 standard stages in order (${want}); it has ${names}`);
  }
  for (const s of c.stages) {
    for (const a of s.articles) known(`${c.slug} "${s.name}"`, a);
    twice(`${c.slug} "${s.name}"`, s.articles);
    if (c.kind !== "destination" && !PHASES.includes(s.when)) errors.push(`${c.slug} step "${s.name}" needs "when": ${PHASES.join(", ")}`);
  }
}
for (const s of standardStages) {
  if (!PHASES.includes(s.when)) errors.push(`standard stage "${s.name}" needs "when"`);
  for (const a of s.general) known(`standard stage "${s.name}"`, a);
  twice(`standard stage "${s.name}"`, s.general);
}
for (const t of topics) {
  if (!Object.values(P).includes(t.pillar)) errors.push(`topic series "${t.pillar}" is not a section`);
  for (const g of t.groups) {
    for (const a of g.articles) known(`${t.pillar} series "${g.name}"`, a);
    if (!PHASES.includes(g.when)) errors.push(`${t.pillar} series "${g.name}" needs "when"`);
  }
  twice(`the ${t.pillar} series`, t.groups.flatMap((g) => g.articles));
}
for (const slug of Object.keys(folded)) if (!/^\/[a-z-]+\/$/.test(folded[slug])) errors.push(`folded ${slug} needs a /section/ target`);

// No orphan articles: every article is in a journey and in a topic series.
const inJourney = new Set([...clusters.flatMap((c) => c.stages.flatMap((s) => s.articles)), ...standardStages.flatMap((s) => s.general)].map((a) => `/${a}/`));
const inTopic = new Set(topics.flatMap((t) => t.groups.flatMap((g) => g.articles)).map((a) => `/${a}/`));
// Each section page is a topic series, so every article must also be in its own section's series.
const ownTopic = new Set(topics.flatMap((t) => t.groups.flatMap((g) => g.articles.filter((x) => x.startsWith(`${t.pillar}/`)))).map((x) => `/${x}/`));
for (const url of refs) {
  if (!ownTopic.has(url)) errors.push(`${url} is not in its own section's topic series`);
  if (!inJourney.has(url)) errors.push(`${url} is not in any journey`);
  if (!inTopic.has(url)) errors.push(`${url} is not in any topic series`);
}
// Every "help" token must resolve to something (see src/lib/journey-help.ts).
const magnets = new Set([...readFileSync("src/lib/magnets.ts", "utf8").matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]));
const cats = new Set([...readFileSync("src/lib/services.ts", "utf8").matchAll(/key: "([A-Z_]+)", label/g)].map((m) => m[1]));
for (const c of [...clusters, { slug: "standard stages", stages: standardStages }])
  for (const s of c.stages)
    for (const h of s.help ?? []) {
      const [t, a] = h.split(":");
      const ok = ["budget", "salary", "compare", "planner", "get-help", "visa", "pay", "rent", "ship", "quiz"].includes(t) && !a ? true : t === "checklist" ? magnets.has(a) : t === "service" ? cats.has(a) : false;
      if (!ok) errors.push(`${c.slug} step "${s.name}" has unknown help "${h}"`);
    }
console.log(`${road.length} articles, ${clusters.length} journeys, ${topics.length} topic series, ${owner.size} keywords`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("OK: every keyword has one URL");
