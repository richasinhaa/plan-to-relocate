// Checks the guide infographics in src/content/infographics/.
//   node scripts/check-infographics.mjs            every infographic that exists
//   node scripts/check-infographics.mjs 12 40      only these guides (and they must have one)
//   node scripts/check-infographics.mjs --all      also fails if any guide has none
// Every number in an infographic must appear in its guide's text, so it carries no figure the guide doesn't.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const ART = new URL("../src/content/articles/", import.meta.url);
const IG = new URL("../src/content/infographics/", import.meta.url);
const args = process.argv.slice(2);
const all = args.includes("--all");
const only = args.filter((a) => /^\d+$/.test(a)).map(Number);

const articles = readdirSync(ART).filter((f) => f.endsWith(".json"));
const igFiles = existsSync(IG) ? readdirSync(IG).filter((f) => f.endsWith(".json")) : [];
const LIMITS = { stats: [3, 6], steps: [3, 7], compare: [3, 7], checklist: [4, 8] };

let failed = 0;
const fail = (f, msg) => { failed++; console.log(`✗ ${f}: ${msg}`); };

const targets = only.length ? articles.filter((f) => only.includes(Number(f.split("-")[0]))) : articles;
let missing = 0;
for (const f of targets) {
  const has = igFiles.includes(f);
  if (!has) {
    missing++;
    if (only.length || all) fail(f, "no infographic");
    continue;
  }
  const a = JSON.parse(readFileSync(new URL(f, ART), "utf8"));
  let ig;
  try {
    ig = JSON.parse(readFileSync(new URL(f, IG), "utf8"));
  } catch (e) {
    fail(f, `not valid JSON (${e.message})`);
    continue;
  }
  const problems = [];
  if (ig.article !== f.replace(/\.json$/, "")) problems.push(`"article" should be "${f.replace(/\.json$/, "")}"`);
  if (ig.pillar !== a.pillar || ig.slug !== a.slug) problems.push(`pillar/slug must be ${a.pillar}/${a.slug}`);
  for (const k of ["title", "source"]) if (!ig[k] || typeof ig[k] !== "string") problems.push(`missing ${k}`);
  if (ig.asOf !== undefined && (typeof ig.asOf !== "string" || !ig.asOf.trim())) problems.push("asOf must be text, or left out for a guide with no dated figures");
  if (ig.title && ig.title.length > 70) problems.push(`title is ${ig.title.length} characters (max 70)`);
  if (ig.subtitle && ig.subtitle.length > 140) problems.push(`subtitle is ${ig.subtitle.length} characters (max 140)`);
  if (ig.source && ig.source.length > 80) problems.push(`source is ${ig.source.length} characters (max 80)`);
  const lim = LIMITS[ig.type];
  if (!lim) problems.push(`type must be one of ${Object.keys(LIMITS).join(", ")}`);
  const list = ig.type === "compare" ? ig.rows : ig.items;
  if (lim && (!Array.isArray(list) || list.length < lim[0] || list.length > lim[1])) problems.push(`${ig.type} needs ${lim[0]}–${lim[1]} ${ig.type === "compare" ? "rows" : "items"}`);
  const long = (s, max, what) => { if (typeof s !== "string" || !s.trim()) problems.push(`empty ${what}`); else if (s.length > max) problems.push(`${what} "${s.slice(0, 30)}…" is ${s.length} characters (max ${max})`); };
  if (Array.isArray(list)) {
    for (const it of list) {
      if (ig.type === "stats") { long(it.value, 18, "value"); long(it.label, 60, "label"); if (it.note) long(it.note, 70, "note"); }
      if (ig.type === "steps") { long(it.title, 70, "step title"); if (it.text) long(it.text, 120, "step text"); }
      if (ig.type === "checklist") long(it.text, 90, "checklist item");
      if (ig.type === "compare") { long(it.label, 32, "row label"); long(it.a, 30, "cell"); long(it.b, 30, "cell"); }
    }
  }
  if (ig.type === "compare" && (!Array.isArray(ig.columns) || ig.columns.length !== 2)) problems.push("compare needs two columns");

  // Every number must be in the guide's own text.
  const text = [a.title, a.summary, a.body, ...(a.faqs ?? []).flatMap((q) => [q.q, q.a])].join("\n");
  const flat = text.replace(/\u00a0/g, " ");
  const strings = JSON.stringify({ ...ig, article: "", slug: "" });
  const nums = new Set(strings.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []);
  for (const n of nums) {
    if (/^(19|20)\d\d$/.test(n) && flat.includes(n)) continue;
    if (!flat.includes(n)) problems.push(`number ${n} is not in the guide's text`);
  }
  if (/\bAI\b|artificial intelligence/i.test(strings)) problems.push("mentions AI");
  if (problems.length) fail(f, problems.join("; "));
  else console.log(`✓ ${f} (${ig.type}, ${list.length})`);
}
const extra = igFiles.filter((f) => !articles.includes(f));
for (const f of extra) fail(f, "no guide with this file name");
console.log(`${targets.length - missing} of ${targets.length} guides have an infographic${failed ? `, ${failed} problem(s)` : ""}.`);
process.exit(failed ? 1 : 0);
