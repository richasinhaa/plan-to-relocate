// Validates src/content/costs/<city>.json files. Usage: node scripts/check-costs.mjs [city-slug ...]
// Exits non-zero on format errors. Reports whether each city has enough verified figures for its pages.
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("../src/content/costs/", import.meta.url);
const seed = readFileSync(new URL("../prisma/seed.mjs", import.meta.url), "utf8");
const defs = new Map([...seed.matchAll(/\["([a-z0-9_]+)", "[^"]*", "([A-Z]+)",/g)].map((m) => [m[1], m[2]]));
const want = new Set(process.argv.slice(2));
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const BANNED = /numbeo|expatistan|livingcost|costoflive|teleport\.org/i;
let bad = 0;
for (const f of readdirSync(dir).filter((n) => n.endsWith(".json") && !n.startsWith("_"))) {
  const city = f.replace(/\.json$/, "");
  if (want.size && !want.has(city)) continue;
  const rows = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
  const errs = [];
  const keys = new Set();
  for (const [i, r] of rows.entries()) {
    const at = `#${i + 1} ${r.key}`;
    if (!defs.has(r.key)) errs.push(`${at}: unknown key`);
    if (keys.has(r.key)) errs.push(`${at}: duplicate key`);
    keys.add(r.key);
    if (typeof r.value !== "number" || !(r.value > 0)) errs.push(`${at}: value must be a positive number`);
    if (!/^[A-Z]{3}$/.test(r.currency ?? "")) errs.push(`${at}: currency`);
    if (!["OFFICIAL", "OWN_RESEARCH", "THIRD_PARTY"].includes(r.sourceType)) errs.push(`${at}: sourceType`);
    if (!/^https?:\/\//.test(r.sourceUrl ?? "")) errs.push(`${at}: sourceUrl`);
    if (BANNED.test(r.sourceUrl ?? "") || BANNED.test(r.sourceName ?? "")) errs.push(`${at}: crowd-sourced cost sites are not allowed`);
    for (const k of ["sourceName", "referencePeriod", "method", "evidence"]) if (!r[k]) errs.push(`${at}: missing ${k}`);
    if (!DATE.test(r.retrievedOn ?? "")) errs.push(`${at}: retrievedOn`);
    if (r.nextCheck !== undefined && !DATE.test(r.nextCheck)) errs.push(`${at}: nextCheck`);
    if (r.cadence !== undefined && !["SCHEDULED", "IRREGULAR", "MARKET", "STABLE"].includes(r.cadence)) errs.push(`${at}: cadence`);
    if (!["PASS", "FAIL", "PENDING"].includes(r.factCheck?.result)) errs.push(`${at}: factCheck.result`);
  }
  const pass = rows.filter((r) => r.factCheck?.result === "PASS");
  const cats = new Set(pass.map((r) => defs.get(r.key)));
  const pending = rows.filter((r) => r.factCheck?.result === "PENDING").length;
  const page = pass.length >= 15 && cats.size >= 5 ? "cost page: yes" : "cost page: no (needs 15 in 5 categories)";
  const tool = pass.length >= 4 && cats.size >= 2 ? "comparison: yes" : "comparison: no";
  console.log(`${city}: ${rows.length} entries, ${pass.length} verified in ${cats.size} categories, ${pending} pending · ${page} · ${tool}`);
  if (errs.length) { bad++; console.log(`  ${errs.join("\n  ")}`); }
}
process.exit(bad ? 1 : 0);
