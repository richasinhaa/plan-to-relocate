// Validates src/content/articles/*.json against docs/content/writing-spec.md.
import { readFileSync, readdirSync } from "node:fs";
const root = new URL("../", import.meta.url);
const roadmap = JSON.parse(readFileSync(new URL("src/content/roadmap.json", root)));
const SEC = { WHERE_TO_LIVE: "where-to-live", COST_OF_LIVING: "cost-of-living", RELOCATION: "relocation", HOUSING: "housing", CAREER: "career", MONEY: "money", EDUCATION: "education", LIFESTYLE: "lifestyle" };
const CITIES = ["london", "manchester", "dubai", "abu-dhabi", "toronto", "vancouver", "sydney", "melbourne", "dublin", "amsterdam", "singapore", "lisbon"];
const COUNTRIES = ["united-kingdom", "united-arab-emirates", "canada", "australia", "ireland", "netherlands", "singapore", "portugal"];
const allowed = new Set([
  "/tools/", "/tools/salary-living-expense-calculator/", "/tools/relocation-budget-planner/", "/tools/city-comparison/", "/methodology/",
  ...roadmap.map((r) => `/${SEC[r.pillar]}/${r.slug}/`), ...CITIES.map((c) => `/cities/${c}/`), ...CITIES.map((c) => `/cities/${c}/cost-of-living/`), ...COUNTRIES.map((c) => `/countries/${c}/`),
]);
const BANNED = [/fast-paced world/i, /\bdelve/i, /navigat\w* the complexit/i, /it'?s important to note/i, /\bunlock\b/i, /game[- ]changer/i];
const dir = new URL("src/content/articles/", root);
const only = process.argv.slice(2).map(Number).filter(Boolean);
let failed = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort((a, b) => parseInt(a) - parseInt(b))) {
  const p = [];
  let a;
  try { a = JSON.parse(readFileSync(new URL(f, dir))); } catch (e) { console.log(`✗ ${f}: invalid JSON (${e.message})`); failed++; continue; }
  if (only.length && !only.includes(a.n)) continue;
  const r = roadmap.find((x) => x.n === a.n);
  if (!r) p.push("n not in roadmap");
  else {
    if (a.slug !== r.slug || a.pillar !== r.pillar) p.push("slug/pillar must match roadmap");
    if (a.primaryKeyword !== r.keyword) p.push("primaryKeyword must match roadmap");
    if (f !== `${a.n}-${a.slug}.json`) p.push(`file name should be ${a.n}-${a.slug}.json`);
  }
  const words = (a.body ?? "").split(/\s+/).filter(Boolean).length;
  if (words < 1500 || words > 2000) p.push(`body is ${words} words (need 1,500–2,000)`);
  if (!a.title) p.push("title missing");
  if (!a.metaTitle || a.metaTitle.length > 60) p.push(`metaTitle ${a.metaTitle?.length ?? 0} chars (≤60)`);
  if (!a.metaDescription || a.metaDescription.length < 110 || a.metaDescription.length > 155) p.push(`metaDescription ${a.metaDescription?.length ?? 0} chars (110–155)`);
  if (!Array.isArray(a.secondaryKeywords) || a.secondaryKeywords.length < 3) p.push("need 3+ secondaryKeywords");
  const bullets = (a.summary ?? "").split("\n").filter((l) => l.trim().startsWith("- ")).length;
  if (bullets < 3 || bullets > 5) p.push(`summary has ${bullets} bullets (3–5)`);
  if (!Array.isArray(a.faqs) || a.faqs.length < 4 || a.faqs.length > 6) p.push("need 4–6 faqs");
  if (!Array.isArray(a.sources) || a.sources.length < 3) p.push("need 3+ sources");
  (a.sources ?? []).forEach((s, i) => {
    if (!/^https?:\/\//.test(s.url ?? "")) p.push(`source ${i + 1} url`);
    if (!["OFFICIAL", "THIRD_PARTY"].includes(s.sourceType)) p.push(`source ${i + 1} sourceType`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.accessedOn ?? "")) p.push(`source ${i + 1} accessedOn`);
  });
  if ((a.sources ?? []).filter((s) => s.sourceType === "OFFICIAL").length < 2) p.push("need at least 2 OFFICIAL sources");
  if (a.factCheck) {
    const fc = a.factCheck;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fc.checkedOn ?? "")) p.push("factCheck.checkedOn");
    if (!["PASS", "FAIL"].includes(fc.result)) p.push("factCheck.result must be PASS or FAIL");
    if (!Array.isArray(fc.unresolved)) p.push("factCheck.unresolved must be an array");
    if (fc.result === "PASS" && fc.unresolved?.length) p.push("factCheck PASS with unresolved items");
  }
  const body = a.body ?? "";
  if (/^# /m.test(body)) p.push("no H1 (#) in body");
  if (/<[a-z][^>]*>/i.test(body)) p.push("raw HTML in body");
  if ((body.match(/^## /gm) ?? []).length < 4) p.push("need 4+ ## sections");
  const internal = [...body.matchAll(/\]\((\/[^)\s#?]*)/g)].map((m) => m[1]);
  const bad = internal.filter((l) => !allowed.has(l));
  if (bad.length) p.push(`unknown internal links: ${[...new Set(bad)].join(", ")}`);
  if (new Set(internal.filter((l) => allowed.has(l))).size < 4) p.push("need 4+ distinct internal links");
  if (r && internal.includes(`/${SEC[r.pillar]}/${r.slug}/`)) p.push("links to itself");
  // Keyword placement: the keyword's main words (not the exact phrase, which can read badly) must appear early and in a heading.
  const STOP = new Set(["a", "an", "the", "in", "to", "of", "for", "on", "and", "or", "is", "do", "does", "i", "my", "if", "how", "what", "can", "from", "with", "vs", "after", "before", "need", "should", "when"]);
  const stem = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(ies|es|s)$/, "");
  const kwWords = (r?.keyword ?? "").split(/\s+/).map(stem).filter((w) => w && !STOP.has(w));
  const share = (text) => { const t = new Set(text.split(/\s+/).map(stem)); return kwWords.length ? kwWords.filter((w) => t.has(w)).length / kwWords.length : 1; };
  if (share(body.split(/\s+/).slice(0, 120).join(" ")) < 0.75) p.push("primary keyword's main words not in the first ~100 words");
  if (!(body.match(/^##+ .*$/gm) ?? []).some((h) => share(h) >= 0.6)) p.push("primary keyword not reflected in any heading");
  BANNED.forEach((re) => re.test(body) && p.push(`cliché: ${re}`));
  if (r?.immigration && !a.hasImmigrationInfo) p.push("roadmap flags immigration: set hasImmigrationInfo true");
  if (a.hasImmigrationInfo && !/not immigration advice/i.test(body)) p.push("immigration disclaimer sentence missing");
  if (!Array.isArray(a.factCheckNotes) || a.factCheckNotes.length < 1) p.push("factCheckNotes missing");
  if (p.length) { failed++; console.log(`✗ ${f} (${words} words)\n  - ${p.join("\n  - ")}`); }
  else console.log(`✓ ${f} (${words} words)`);
}
process.exit(failed ? 1 : 0);
