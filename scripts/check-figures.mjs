// Validates the figure register (src/content/figures/*.json) against the articles.
// Usage: node scripts/check-figures.mjs [n ...]   (no arguments: every register file)
import { existsSync, readdirSync, readFileSync } from "node:fs";

const dir = new URL("../src/content/", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, dir), "utf8"));
const CADENCES = new Set(["SCHEDULED", "IRREGULAR", "MARKET", "STABLE"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const want = new Set(process.argv.slice(2).map(String));
const files = readdirSync(new URL("figures/", dir)).filter((f) => f.endsWith(".json") && (!want.size || want.has(f.split("-")[0])));
let bad = 0;
for (const f of files) {
  const errs = [];
  if (!existsSync(new URL(`articles/${f}`, dir))) { console.log(`${f}: no article with this file name`); bad++; continue; }
  const a = read(`articles/${f}`);
  const r = read(`figures/${f}`);
  const raw = [a.body, ...(a.faqs ?? []).map((q) => `${q.question ?? q.q ?? ""}\n${q.answer ?? q.a ?? ""}`)].join("\n");
  // Internal links added later don't change the figure: compare against the text without link syntax.
  const text = `${raw}\n${raw.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")}`;
  const urls = new Set((a.sources ?? []).map((s) => s.url));
  if (r.article !== f.replace(/\.json$/, "")) errs.push(`"article" should be ${f.replace(/\.json$/, "")}`);
  if (!Array.isArray(r.figures) || !r.figures.length) errs.push("no figures");
  const labels = new Set();
  for (const [i, x] of (r.figures ?? []).entries()) {
    const at = `#${i + 1} ${x.label ?? ""}`;
    for (const k of ["label", "quote", "value", "asOf", "cadence", "nextCheck", "why"]) if (!x[k]) errs.push(`${at}: missing ${k}`);
    if (labels.has(x.label)) errs.push(`${at}: duplicate label`);
    labels.add(x.label);
    if (x.quote && !text.includes(x.quote)) errs.push(`${at}: quote not found in article: "${x.quote.slice(0, 70)}"`);
    if (x.quote && (x.quote.length < 8 || x.quote.length > 200)) errs.push(`${at}: quote should be 8-200 characters`);
    if (x.sourceUrl && !urls.has(x.sourceUrl)) errs.push(`${at}: sourceUrl is not one of the article's sources`);
    if (x.cadence && !CADENCES.has(x.cadence)) errs.push(`${at}: cadence must be one of ${[...CADENCES].join(", ")}`);
    for (const k of ["asOf", "nextCheck"]) if (x[k] && (!DATE.test(x[k]) || isNaN(Date.parse(x[k])))) errs.push(`${at}: ${k} is not YYYY-MM-DD`);
    if (x.asOf && x.nextCheck && x.nextCheck <= x.asOf) errs.push(`${at}: nextCheck must be after asOf`);
  }
  if (errs.length) { bad++; console.log(`${f}:\n  ${errs.join("\n  ")}`); }
  else console.log(`${f}: OK, ${r.figures.length} figures, earliest check ${r.figures.map((x) => x.nextCheck).sort()[0]}`);
}
if (!files.length) console.log("No register files found.");
process.exit(bad ? 1 : 0);
