// Validates src/content/{sections.json,countries/*.json,cities/*.json} against docs/content/writing-spec.md.
import { existsSync, readFileSync, readdirSync } from "node:fs";
const root = new URL("../", import.meta.url);
const words = (s) => (s ?? "").split(/\s+/).filter(Boolean).length;
let failed = 0;
const report = (name, p) => { if (p.length) { failed++; console.log(`✗ ${name}\n  - ${p.join("\n  - ")}`); } else console.log(`✓ ${name}`); };
const meta = (o, p) => {
  if (!o.metaTitle || o.metaTitle.length > 60) p.push(`metaTitle ${o.metaTitle?.length ?? 0} chars (≤60)`);
  if (!o.metaDescription || o.metaDescription.length < 110 || o.metaDescription.length > 155) p.push(`metaDescription ${o.metaDescription?.length ?? 0} chars (110–155)`);
};
const srcs = (o, p) => {
  if (!Array.isArray(o.sources) || o.sources.length < 3) p.push("need 3+ sources");
  (o.sources ?? []).forEach((s, i) => { if (!/^https?:\/\//.test(s.url ?? "") || !["OFFICIAL", "THIRD_PARTY"].includes(s.sourceType) || !/^\d{4}-\d{2}-\d{2}$/.test(s.accessedOn ?? "")) p.push(`source ${i + 1} incomplete`); });
};
const noHtml = (t, p, label) => { if (/<[a-z][^>]*>/i.test(t ?? "")) p.push(`${label}: raw HTML`); if (/^# /m.test(t ?? "")) p.push(`${label}: no H1`); };
const secFile = new URL("src/content/sections.json", root);
if (existsSync(secFile)) {
  const secs = JSON.parse(readFileSync(secFile));
  for (const s of secs) { const p = []; meta(s, p); const w = words(s.intro); if (w < 150 || w > 260) p.push(`intro ${w} words (150–250)`); noHtml(s.intro, p, "intro"); report(`section ${s.pillar}`, p); }
  if (secs.length !== 8) { failed++; console.log(`✗ sections.json has ${secs.length} sections (need 8)`); }
}
for (const kind of ["countries", "cities"]) {
  const dir = new URL(`src/content/${kind}/`, root);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const p = [];
    let o; try { o = JSON.parse(readFileSync(new URL(f, dir))); } catch (e) { report(`${kind}/${f}`, [`invalid JSON: ${e.message}`]); continue; }
    if (`${o.slug}.json` !== f) p.push("slug must match file name");
    meta(o, p); srcs(o, p);
    if (kind === "countries") { const w = words(o.overview); if (w < 800 || w > 1250) p.push(`overview ${w} words (800–1,200)`); if ((o.overview?.match(/^## /gm) ?? []).length < 4) p.push("overview needs 4+ ## sections"); noHtml(o.overview, p, "overview"); }
    else {
      const g = o.guide ?? {};
      for (const k of ["overview", "neighbourhoods", "transport", "climate", "pros", "cons"]) { const w = words(g[k]); if (w < 150 || w > 360) p.push(`guide.${k} ${w} words (150–350)`); noHtml(g[k], p, `guide.${k}`); }
    }
    report(`${kind}/${f}`, p);
  }
}
process.exit(failed ? 1 : 0);
