// Validates src/content/providers/*.json (service directory listings). Usage: node scripts/check-providers.mjs
import { readdirSync, readFileSync, existsSync } from "node:fs";

const dir = new URL("../src/content/providers/", import.meta.url);
const CATS = ["MOVERS", "RELOCATION_COMPANIES", "HEALTH_INSURANCE", "MONEY_TRANSFER", "BANKING", "IMMIGRATION_ADVICE", "TAX_ADVICE", "RENTAL_AGENTS", "TEMPORARY_HOUSING", "PET_RELOCATION", "OTHER"];
const ISO = { "united-states": "US", canada: "CA", "united-kingdom": "GB", germany: "DE", "united-arab-emirates": "AE", singapore: "SG", australia: "AU" };
const BANNED = /\b(best|top|leading|cheapest|trusted|recommended|#1|number one|award-winning|premier)\b/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

let errors = 0;
const err = (f, s, m) => { errors++; console.log(`${f} ${s ?? ""}: ${m}`); };
const slugs = new Set();
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
for (const f of files) {
  const country = f.replace(/\.json$/, "");
  if (!ISO[country]) err(f, "", "unknown country file name");
  const g = existsSync(new URL(`../src/content/services/${f}`, import.meta.url)) ? JSON.parse(readFileSync(new URL(`../src/content/services/${f}`, import.meta.url), "utf8")) : null;
  const checked = new Set((g?.checks ?? []).map((c) => c.category));
  const list = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
  const counts = {};
  for (const p of list) {
    const s = p.slug;
    if (!SLUG.test(s ?? "")) err(f, s, "bad slug");
    if (slugs.has(s)) err(f, s, "duplicate slug");
    slugs.add(s);
    if (!p.name) err(f, s, "missing name");
    if (!CATS.includes(p.category)) err(f, s, "bad category");
    else if (!checked.has(p.category)) err(f, s, `category ${p.category} has no check on the services page`);
    if (JSON.stringify(p.countries) !== JSON.stringify([ISO[country]])) err(f, s, `countries must be ["${ISO[country]}"]`);
    if (!p.summary || p.summary.length > 260) err(f, s, `summary length ${p.summary?.length}`);
    if (!p.verification || p.verification.length > 200) err(f, s, `verification length ${p.verification?.length}`);
    if (BANNED.test(`${p.summary} ${p.verification}`)) err(f, s, "promotional word");
    if (!/^https:\/\/[^\s]+$/.test(p.website ?? "")) err(f, s, "website must be https");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.verifiedOn ?? "")) err(f, s, "verifiedOn");
    const e = p.evidence ?? {};
    if (!e.registerUrl || !e.registerId || !e.legalName) err(f, s, "evidence incomplete");
    if (p.factCheck?.result !== "PASS") err(f, s, "not fact-checked (factCheck.result PASS required)");
    counts[p.category] = (counts[p.category] ?? 0) + 1;
  }
  console.log(`${f}: ${list.length} listings ${JSON.stringify(counts)}`);
}
console.log(errors ? `${errors} problem(s)` : "All provider files OK");
process.exit(errors ? 1 : 0);
