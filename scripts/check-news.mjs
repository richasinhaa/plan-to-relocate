// Validates src/content/news/*.json against docs/content/news-spec.md. Usage: node scripts/check-news.mjs [file-name-part]
import { readFileSync, readdirSync } from "node:fs";
const root = new URL("../", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, root)));
const roadmap = read("src/content/roadmap.json");
const SEC = { WHERE_TO_LIVE: "where-to-live", COST_OF_LIVING: "cost-of-living", RELOCATION: "relocation", HOUSING: "housing", CAREER: "career", MONEY: "money", EDUCATION: "education", LIFESTYLE: "lifestyle" };
const CITIES = ["new-york", "san-francisco", "austin", "seattle", "london", "manchester", "dubai", "abu-dhabi", "toronto", "vancouver", "sydney", "melbourne", "dublin", "amsterdam", "singapore", "lisbon"];
const COUNTRIES = ["united-states", "united-kingdom", "united-arab-emirates", "canada", "australia", "ireland", "netherlands", "singapore", "portugal"];
const clusters = read("src/content/clusters.json").clusters;
const SERVICE_COUNTRIES = ["united-states", "canada", "united-kingdom", "germany", "united-arab-emirates", "singapore", "australia"];
const allowed = new Set([
  "/news/", "/guides/", ...clusters.map((c) => `/guides/${c.slug}/`), "/services/", ...SERVICE_COUNTRIES.map((c) => `/services/${c}/`),
  "/relocation-planner/", "/get-relocation-help/", "/my-move-plan/", ...Object.values(SEC).map((s) => `/${s}/`),
  "/tools/", "/tools/salary-living-expense-calculator/", "/tools/relocation-budget-planner/", "/tools/city-comparison/", "/tools/take-home-pay-calculator/", "/tools/rent-affordability-calculator/", "/tools/shipping-cost-calculator/", "/tools/work-visa-finder/", "/tools/where-should-i-move-quiz/", "/methodology/",
  ...roadmap.map((r) => `/${SEC[r.pillar]}/${r.slug}/`), ...CITIES.map((c) => `/cities/${c}/`), ...CITIES.map((c) => `/cities/${c}/cost-of-living/`), ...COUNTRIES.map((c) => `/countries/${c}/`),
]);
const BANNED = [
  /fast-paced world/i, /\bdelv(e|es|ing)\b/i, /\bnavigat(e|es|ing)\b/i, /\blandscape\b/i, /\brealm\b/i, /\btapestry\b/i, /\bembark/i,
  /\bjourney\b/i, /\bseamless/i, /\brobust\b/i, /\bcrucial\b/i, /\bunlock/i, /game[- ]changer/i, /in today'?s\b/i,
  /it'?s (important|worth) (to note|noting)/i, /whether you'?re/i, /look no further/i, /rest assured/i, /\bcomprehensive\b/i,
  /\bultimate\b/i, /\bmoreover\b/i, /\bfurthermore\b/i, /in conclusion/i, /plays? a (key|vital|crucial) role/i, /everything you need to know/i,
  /\bbreaking\b/i, /\bshock(ing)?\b/i, /you won'?t believe/i, /\bslams?\b/i,
];
const FAKE_EXPERIENCE = [/\b(when|after) (i|we) (moved|relocated|arrived|landed)\b/i, /\b(i|we) (moved|relocated|lived) (to|in|from)\b/i, /\bin my (own )?experience\b/i, /\b(a|one of our) readers? (told|wrote to|emailed) us\b/i];
const BOSSY = [/\byou (must|should)\b/i, /\bone (must|should)\b/i, /\bensure\b/i, /\bmake sure\b/i, /\bit is (advisable|essential|recommended|necessary|imperative)\b/i, /(^|[.!?]\s+)(do not|never) /im];
const ADVICE = [/\bwe (recommend|advise|suggest) (that )?you\b/i, /\byou (need to|have to) (apply|file|pay|submit)\b/i];
// Owner rule (December 30, 2026): nothing controversial or legally difficult.
const SENSITIVE = [/\bdeport/i, /\bdetention\b|\bdetained\b/i, /\bjail\b|\bimprison/i, /\bmisdemeanou?r\b/i, /\bpenalt(y|ies)\b/i, /\bfines?\b(?! print)/i, /\blawsuits?\b|\bsued\b/i, /\bcourt\b/i, /\bexecutive order\b/i, /\b(travel )?ban(s|ned)?\b/i, /\basylum\b|\brefugee/i, /\binadmissib/i, /\benforcement\b|\braids?\b/i, /\billegal\b|\bundocumented\b/i, /\belection\b/i, /\bEB-?5\b|\binvestor (visa|program|green card)/i];
const PILLARS = Object.keys(SEC);
const guideSlugs = new Set(readdirSync(new URL("src/content/articles/", root)).filter((f) => f.endsWith(".json")).map((f) => read(`src/content/articles/${f}`).slug));

const dir = new URL("src/content/news/", root);
const only = process.argv[2];
const files = readdirSync(dir).filter((f) => f.endsWith(".json") && (!only || f.includes(only))).sort();
const all = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => ({ f, a: read(`src/content/news/${f}`) }));
let failed = 0;
for (const f of files) {
  const p = [];
  let a;
  try { a = read(`src/content/news/${f}`); } catch (e) { console.log(`✗ ${f}: invalid JSON (${e.message})`); failed++; continue; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.newsDate ?? "")) p.push("newsDate (YYYY-MM-DD, the day of the announcement)");
  if (f !== `${a.newsDate}-${a.slug}.json`) p.push(`file name should be ${a.newsDate}-${a.slug}.json`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug ?? "") || (a.slug ?? "").length > 80) p.push("slug: lowercase words joined by hyphens, under 80 characters");
  if (guideSlugs.has(a.slug)) p.push("slug is already used by a guide");
  const twin = all.find((o) => o.f !== f && o.a.slug === a.slug);
  if (twin) p.push(`slug also used by ${twin.f}`);
  if (!PILLARS.includes(a.pillar)) p.push(`pillar must be one of ${PILLARS.join(", ")}`);
  const words = (a.body ?? "").split(/\s+/).filter(Boolean).length;
  if (words < 500 || words > 900) p.push(`body is ${words} words (need 500–900)`);
  if (!a.title || a.title.length > 110) p.push("title (up to 110 characters)");
  if (!a.metaTitle || a.metaTitle.length > 60) p.push(`metaTitle ${a.metaTitle?.length ?? 0} chars (≤60)`);
  if (!a.metaDescription || a.metaDescription.length < 110 || a.metaDescription.length > 155) p.push(`metaDescription ${a.metaDescription?.length ?? 0} chars (110–155)`);
  if (!a.primaryKeyword) p.push("primaryKeyword");
  if (!Array.isArray(a.secondaryKeywords) || a.secondaryKeywords.length < 2) p.push("need 2+ secondaryKeywords");
  const bullets = (a.summary ?? "").split("\n").filter((l) => l.trim().startsWith("- ")).length;
  if (bullets < 3 || bullets > 5) p.push(`summary has ${bullets} bullets (3–5)`);
  if (!Array.isArray(a.faqs) || a.faqs.length < 2 || a.faqs.length > 4) p.push("need 2–4 faqs");
  if (!Array.isArray(a.sources) || a.sources.length < 3) p.push("need 3+ sources");
  (a.sources ?? []).forEach((s, i) => {
    if (!/^https:\/\//.test(s.url ?? "")) p.push(`source ${i + 1} url`);
    if (!["OFFICIAL", "THIRD_PARTY"].includes(s.sourceType)) p.push(`source ${i + 1} sourceType`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.accessedOn ?? "")) p.push(`source ${i + 1} accessedOn`);
  });
  if ((a.sources ?? []).filter((s) => s.sourceType === "OFFICIAL").length < 2) p.push("need at least 2 OFFICIAL sources (the announcement and the rule or fee page)");
  if (!a.trend || !a.trend.query) p.push("trend.query: the search people are making that this story answers");
  const body = a.body ?? "";
  if (/^# /m.test(body)) p.push("no H1 (#) in body");
  if (/<[a-z][^>]*>/i.test(body)) p.push("raw HTML in body");
  if ((body.match(/^## /gm) ?? []).length < 3) p.push("need 3+ ## sections");
  const internal = [...body.matchAll(/\]\((\/[^)\s#?]*)/g)].map((m) => m[1]);
  const bad = internal.filter((l) => !allowed.has(l));
  if (bad.length) p.push(`unknown internal links: ${[...new Set(bad)].join(", ")}`);
  if (new Set(internal.filter((l) => allowed.has(l))).size < 3) p.push("need 3+ distinct internal links (related guides, tools)");
  if (!/\b(19|20)\d{2}\b/.test(body.split("\n").slice(0, 6).join(" "))) p.push("say when it was announced or takes effect, with the year, in the opening");
  const prose = [a.title, a.metaTitle, a.metaDescription, a.summary, body, ...(a.faqs ?? []).flatMap((q) => [q.q, q.a])].join("\n");
  BANNED.forEach((re) => re.test(prose) && p.push(`sounds mass-produced or clickbait: ${re}`));
  FAKE_EXPERIENCE.forEach((re) => re.test(prose) && p.push(`claims first-hand experience: ${re}`));
  BOSSY.forEach((re) => re.test(prose) && p.push(`bossy or textbook phrasing: ${re}`));
  ADVICE.forEach((re) => re.test(prose) && p.push(`reads as individual advice: ${re}`));
  SENSITIVE.forEach((re) => re.test(prose) && p.push(`controversial or legally difficult topic (owner rule: leave these stories out): ${re}`));
  if (/\b(ai|chatgpt|artificial intelligence|language model)\b/i.test(prose)) p.push("mentions AI");
  if (a.hasImmigrationInfo && !/not immigration advice/i.test(body)) p.push("immigration disclaimer sentence missing");
  if (!Array.isArray(a.factCheckNotes) || a.factCheckNotes.length < 1) p.push("factCheckNotes missing");
  if (p.length) { failed++; console.log(`✗ ${f} (${words} words)\n  - ${p.join("\n  - ")}`); }
  else console.log(`✓ ${f} (${words} words)`);
}
if (!files.length) console.log("No news files.");
process.exit(failed ? 1 : 0);
