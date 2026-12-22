// Validates src/content/comparisons/*.json (city-vs-city pages). Usage: node scripts/check-comparisons.mjs [slug...]
import { existsSync, readFileSync, readdirSync } from "node:fs";
const root = new URL("../", import.meta.url);
const SEC = { WHERE_TO_LIVE: "where-to-live", COST_OF_LIVING: "cost-of-living", RELOCATION: "relocation", HOUSING: "housing", CAREER: "career", MONEY: "money", EDUCATION: "education", LIFESTYLE: "lifestyle" };
const CITIES = readdirSync(new URL("src/content/costs/", root)).filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", ""));
const COUNTRIES = ["united-states", "united-kingdom", "united-arab-emirates", "canada", "australia", "ireland", "netherlands", "singapore", "portugal"];
const roadmap = JSON.parse(readFileSync(new URL("src/content/roadmap.json", root)));
const clusters = JSON.parse(readFileSync(new URL("src/content/clusters.json", root))).clusters;
const allowed = new Set([
  "/guides/", ...clusters.map((c) => `/guides/${c.slug}/`), "/services/", "/relocation-planner/", "/get-relocation-help/", "/compare/",
  "/tools/", "/tools/salary-living-expense-calculator/", "/tools/relocation-budget-planner/", "/tools/city-comparison/", "/methodology/",
  ...roadmap.map((r) => `/${SEC[r.pillar]}/${r.slug}/`), ...CITIES.map((c) => `/cities/${c}/`), ...CITIES.map((c) => `/cities/${c}/cost-of-living/`), ...COUNTRIES.map((c) => `/countries/${c}/`),
]);
const BANNED = [
  /fast-paced world/i, /\bdelv(e|es|ing)\b/i, /\bnavigat(e|es|ing)\b/i, /\blandscape\b/i, /\brealm\b/i, /\btapestry\b/i, /\bembark/i,
  /\bjourney\b/i, /\bseamless/i, /\brobust\b/i, /\bcrucial\b/i, /\bunlock/i, /game[- ]changer/i, /in today'?s\b/i,
  /it'?s (important|worth) (to note|noting)/i, /whether you'?re/i, /look no further/i, /rest assured/i, /\bcomprehensive\b/i,
  /\bultimate\b/i, /\bmoreover\b/i, /\bfurthermore\b/i, /in conclusion/i, /plays? a (key|vital|crucial) role/i, /everything you need to know/i,
  /\bAI\b/, /artificial intelligence/i, /numbeo|expatistan|livingcost|costoflive|teleport\.org/i,
  /\b(when|after) (i|we) (moved|relocated|arrived)\b/i, /\bin my (own )?experience\b/i,
];
const BRIT = /\b(colour|neighbourhood|centre|organis|licence\b|programme|favourite|flat(mates?)?\b)/i;
const words = (t) => (t ?? "").split(/\s+/).filter(Boolean).length;
const KEYS = ["cost", "housing", "lifestyle", "career"];
const only = process.argv.slice(2);
const dir = new URL("src/content/comparisons/", root);
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
const keywords = new Map();
let failed = 0;
for (const f of files.sort()) {
  let c;
  try { c = JSON.parse(readFileSync(new URL(f, dir))); } catch (e) { console.log(`✗ ${f}: invalid JSON (${e.message})`); failed++; continue; }
  if (only.length && !only.includes(c.slug)) continue;
  const p = [], w = [];
  if (f !== `${c.slug}.json`) p.push(`file name should be ${c.slug}.json`);
  if (c.slug !== `${c.cityA}-vs-${c.cityB}`) p.push("slug must be {cityA}-vs-{cityB}");
  for (const k of ["cityA", "cityB"]) if (!CITIES.includes(c[k])) p.push(`${k} "${c[k]}" is not a site city`);
  const kw = (c.primaryKeyword ?? "").toLowerCase();
  if (!kw) p.push("primaryKeyword missing");
  if (keywords.has(kw)) p.push(`primaryKeyword also used by ${keywords.get(kw)}`); else keywords.set(kw, c.slug);
  if (!c.metaTitle || c.metaTitle.length > 60) p.push(`metaTitle missing or over 60 chars (${c.metaTitle?.length ?? 0})`);
  if (!c.metaDescription || c.metaDescription.length < 120 || c.metaDescription.length > 160) p.push(`metaDescription must be 120–160 chars (${c.metaDescription?.length ?? 0})`);
  const kwRe = new RegExp(kw.split(/\s+/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\W+(?:\\w+\\W+){0,2}?"), "i");
  if (kw && !kwRe.test(c.metaDescription ?? "")) p.push("primaryKeyword (or a close variant) not in metaDescription");
  if (words(c.verdict) < 60 || words(c.verdict) > 220) p.push(`verdict should be 60–220 words (${words(c.verdict)})`);
  for (const k of KEYS) if (words(c.sections?.[k]) < 180) p.push(`section "${k}" too short (${words(c.sections?.[k])} words, min 180)`);
  const all = [c.verdict, ...KEYS.map((k) => c.sections?.[k] ?? "")].join("\n\n");
  const total = words(all);
  if (total < 1300 || total > 2200) p.push(`total ${total} words (want 1,300–2,200)`);
  if (kw && !kwRe.test(all.split(/\s+/).slice(0, 120).join(" "))) p.push("primaryKeyword (or close variant) not in the first 120 words");
  for (const re of BANNED) { const m = all.match(re) || (c.metaTitle ?? "").match(re); if (m) p.push(`banned phrase: "${m[0]}"`); }
  const b = all.replace(/\]\([^)]*\)/g, "](link)").match(BRIT); if (b) w.push(`British spelling? "${b[0]}"`);
  if (/^#\s/m.test(all)) p.push("no H1 headings inside sections");
  for (const m of all.matchAll(/\]\((\/[^)\s]*)\)/g)) if (!allowed.has(m[1])) p.push(`internal link not on the site: ${m[1]}`);
  for (const m of all.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) if (!(c.sources ?? []).some((s) => s.url === m[1])) w.push(`external link not in sources: ${m[1]}`);
  if (!all.includes(`/cities/${c.cityA}/`) || !all.includes(`/cities/${c.cityB}/`)) w.push("link both city guides (/cities/{slug}/) somewhere");
  const src = c.sources ?? [];
  if (src.length < 6) p.push(`only ${src.length} sources (min 6)`);
  for (const s of src) {
    if (!s.title || !s.publisher || !/^https:\/\//.test(s.url ?? "")) p.push(`source incomplete: ${s.title ?? s.url}`);
    if (!["OFFICIAL", "THIRD_PARTY", "OWN_RESEARCH"].includes(s.sourceType)) p.push(`bad sourceType: ${s.sourceType}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.accessedOn ?? "")) p.push(`bad accessedOn: ${s.accessedOn}`);
  }
  if (!src.some((s) => s.sourceType === "OFFICIAL")) p.push("no OFFICIAL source");
  if (!c.factCheckNotes) w.push("factCheckNotes empty");
  if (c.factCheck && !["PASS", "FAIL"].includes(c.factCheck.result)) p.push("factCheck.result must be PASS or FAIL");
  const status = c.factCheck?.result === "PASS" && !(c.factCheck.unresolved ?? []).length ? "checked" : "NOT CHECKED (won't load)";
  if (p.length) { failed++; console.log(`✗ ${c.slug} (${total} words)`); p.forEach((x) => console.log(`   - ${x}`)); }
  else console.log(`✓ ${c.slug} (${total} words, ${src.length} sources, ${status})`);
  w.forEach((x) => console.log(`   ! ${x}`));
}
if (!files.length) console.log("No comparison files yet.");
process.exit(failed ? 1 : 0);
