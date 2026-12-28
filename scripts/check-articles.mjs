// Validates src/content/articles/*.json against docs/content/writing-spec.md.
import { existsSync, readFileSync, readdirSync } from "node:fs";
const root = new URL("../", import.meta.url);
const roadmap = JSON.parse(readFileSync(new URL("src/content/roadmap.json", root)));
const SEC = { WHERE_TO_LIVE: "where-to-live", COST_OF_LIVING: "cost-of-living", RELOCATION: "relocation", HOUSING: "housing", CAREER: "career", MONEY: "money", EDUCATION: "education", LIFESTYLE: "lifestyle" };
const CITIES = ["new-york", "san-francisco", "austin", "seattle", "london", "manchester", "dubai", "abu-dhabi", "toronto", "vancouver", "sydney", "melbourne", "dublin", "amsterdam", "singapore", "lisbon"];
const COUNTRIES = ["united-states", "united-kingdom", "united-arab-emirates", "canada", "australia", "ireland", "netherlands", "singapore", "portugal"];
const clusters = JSON.parse(readFileSync(new URL("src/content/clusters.json", root))).clusters;
const SERVICE_COUNTRIES = ["united-states", "canada", "united-kingdom", "germany", "united-arab-emirates", "singapore", "australia"];
const allowed = new Set([
  "/guides/", ...clusters.map((c) => `/guides/${c.slug}/`), "/services/", ...SERVICE_COUNTRIES.map((c) => `/services/${c}/`),
  "/relocation-planner/", "/get-relocation-help/", "/my-move-plan/", ...Object.values(SEC).map((s) => `/${s}/`),
  "/tools/", "/tools/salary-living-expense-calculator/", "/tools/relocation-budget-planner/", "/tools/city-comparison/", "/tools/take-home-pay-calculator/", "/tools/rent-affordability-calculator/", "/tools/shipping-cost-calculator/", "/tools/work-visa-finder/", "/tools/where-should-i-move-quiz/", "/methodology/",
  ...roadmap.map((r) => `/${SEC[r.pillar]}/${r.slug}/`), ...CITIES.map((c) => `/cities/${c}/`), ...CITIES.map((c) => `/cities/${c}/cost-of-living/`), ...COUNTRIES.map((c) => `/countries/${c}/`),
]);
// Words and phrases that make writing read as mass-produced (see writing-spec "Sounding human").
const BANNED = [
  /fast-paced world/i, /\bdelv(e|es|ing)\b/i, /\bnavigat(e|es|ing)\b/i, /\blandscape\b/i, /\brealm\b/i, /\btapestry\b/i, /\bembark/i,
  /\bjourney\b/i, /\bseamless/i, /\brobust\b/i, /\bcrucial\b/i, /\bunlock/i, /game[- ]changer/i, /in today'?s\b/i,
  /it'?s (important|worth) (to note|noting)/i, /whether you'?re/i, /look no further/i, /rest assured/i, /\bcomprehensive\b/i,
  /\bultimate\b/i, /\bmoreover\b/i, /\bfurthermore\b/i, /in conclusion/i, /plays? a (key|vital|crucial) role/i, /everything you need to know/i,
];
// Invented first-hand experience (writing-spec "E-E-A-T"): the site never claims experiences it didn't have.
const FAKE_EXPERIENCE = [/\b(when|after) (i|we) (moved|relocated|arrived|landed)\b/i, /\b(i|we) (moved|relocated|lived) (to|in|from)\b/i, /\bin my (own )?experience\b/i, /\b(a|one of our) readers? (told|wrote to|emailed) us\b/i, /\bour (own )?move to\b/i];
// Bossy or textbook phrasing (writing-spec "Warm, friendly voice", December 28, 2026): checked on guides written
// from then on (number WARM_FROM and up); earlier guides were written to the older, more formal voice.
const WARM_FROM = 207;
const BOSSY = [/\byou (must|should)\b/i, /\bone (must|should)\b/i, /\bensure\b/i, /\bmake sure\b/i, /\bit is (advisable|essential|recommended|necessary|imperative)\b/i, /(^|[.!?]\s+)(do not|never) /im];
const GENERIC_H2 = /^(next steps|illustrative examples?|conclusion|final thoughts|key takeaways|summary|overview|at a glance|faqs?|what we mean by|how we define|what (changes|moves|pushes) the (number|figure|answer))/i;
const BAD_OPENING = /^(on our (numbers|figures|illustration)|in this (guide|article)|this (guide|article)|if you'?re (thinking|planning)|moving abroad is)/i;
const norm = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
// Cross-article data: other titles and headings, to catch templated patterns.
const ALL = readdirSync(new URL("src/content/articles/", root)).filter((f) => f.endsWith(".json"))
  .map((f) => { try { return JSON.parse(readFileSync(new URL(`src/content/articles/${f}`, root))); } catch { return null; } }).filter(Boolean);
const h2s = (a) => [...(a.body ?? "").matchAll(/^## (.*)$/gm)].map((m) => norm(m[1]));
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
  // Every article needs its figure register (see docs/content/writing-spec.md, "Keeping figures current").
  if (!existsSync(new URL(`../src/content/figures/${f}`, import.meta.url))) p.push(`no figure register: add src/content/figures/${f} (node scripts/check-figures.mjs ${a.n})`);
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
  const prose = [a.title, a.metaTitle, a.metaDescription, a.summary, body, ...(a.faqs ?? []).flatMap((q) => [q.q, q.a])].join("\n");
  BANNED.forEach((re) => re.test(prose) && p.push(`sounds mass-produced: ${re}`));
  FAKE_EXPERIENCE.forEach((re) => re.test(prose) && p.push(`claims first-hand experience the site doesn't have: ${re}`));
  if (Number(a.n) >= WARM_FROM || process.env.WARM) BOSSY.forEach((re) => re.test(prose) && p.push(`bossy or textbook phrasing (be warm, explain and suggest): ${re}`));
  // Not templated: own title shape, own headings, own opening.
  const others = ALL.filter((o) => o.n !== a.n);
  const head = (t) => norm(t ?? "").split(" ").slice(0, 4).join(" ");
  const twin = others.find((o) => head(o.title) === head(a.title));
  if (twin) p.push(`title starts like #${twin.n} ("${twin.title}"): vary the pattern`);
  if (/ explained\b|complete guide|step-by-step guide/i.test(a.title ?? "")) p.push("title uses a stock pattern");
  if (norm(a.metaTitle ?? "") === norm(a.title ?? "")) p.push("metaTitle should not just repeat the title");
  for (const h of h2s(a)) {
    if (GENERIC_H2.test(h)) p.push(`generic heading: "${h}"`);
    const dup = others.find((o) => h2s(o).includes(h));
    if (dup) p.push(`heading "${h}" also used in #${dup.n}`);
  }
  const firstLine = body.split("\n").find((l) => l.trim() && !l.startsWith("#")) ?? "";
  if (BAD_OPENING.test(firstLine.trim())) p.push("opening sentence uses a stock formula");
  if (r?.immigration && !a.hasImmigrationInfo) p.push("roadmap flags immigration: set hasImmigrationInfo true");
  if (a.hasImmigrationInfo && !/not immigration advice/i.test(body)) p.push("immigration disclaimer sentence missing");
  if (!Array.isArray(a.factCheckNotes) || a.factCheckNotes.length < 1) p.push("factCheckNotes missing");
  if (p.length) { failed++; console.log(`✗ ${f} (${words} words)\n  - ${p.join("\n  - ")}`); }
  else console.log(`✓ ${f} (${words} words)`);
}
process.exit(failed ? 1 : 0);
