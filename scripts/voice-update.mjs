// Checks a reworded guide against its last committed version and writes the update that carries the new wording
// to the published copy. Wording may change; facts may not.
// Usage: node scripts/voice-update.mjs <n> [n ...]   (run before committing the reworded article files)
// Fails a guide if any number or link changed, or a heading, table or paragraph was added, removed or moved
// (a table's wording may change, never its rows, numbers or links).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const DATE = "2026-12-28";
const blocks = (md) => (md ?? "").replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
const kind = (b) => (/^#{1,6} /.test(b) ? `h:${b}` : /^\|/.test(b) ? "table" : /^([-*]|\d+\.) /.test(b) ? "list" : "p");
const nums = (t) => (t.replace(/\]\([^)]*\)/g, "]").match(/\d+(?:[.,]\d+)*/g) ?? []).sort().join(" ");
const links = (t) => (t.match(/\]\(([^)]*)\)/g) ?? []).sort().join(" ");
const all = (a) => [a.summary ?? "", a.body ?? "", ...(a.faqs ?? []).flatMap((q) => [q.q ?? q.question ?? "", q.a ?? q.answer ?? ""])].join("\n");

const MIN_CHANGE = 0.2;
/** Share of words not kept in place (1 - longest-common-subsequence / length), word by word. */
function changedShare(a, b) {
  const x = a.split(/\s+/).filter(Boolean), y = b.split(/\s+/).filter(Boolean);
  let prev = new Array(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i++) {
    const cur = new Array(y.length + 1).fill(0);
    for (let j = 1; j <= y.length; j++) cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return 1 - (2 * prev[y.length]) / (x.length + y.length || 1);
}

let bad = 0;
const files = readdirSync(new URL("src/content/articles/", root));
for (const n of process.argv.slice(2)) {
  const f = files.find((x) => x.startsWith(`${n}-`) && x.endsWith(".json"));
  if (!f) { console.log(`${n}: no article`); bad++; continue; }
  const path = `src/content/articles/${f}`;
  const old = JSON.parse(execFileSync("git", ["show", `HEAD:${path}`], { cwd: root, encoding: "utf8" }));
  const now = JSON.parse(readFileSync(new URL(path, root), "utf8"));
  const errs = [];
  for (const k of ["title", "metaTitle", "metaDescription", "slug", "pillar"]) if (old[k] !== now[k]) errs.push(`${k} changed (keep it)`);
  if (nums(all(old)) !== nums(all(now))) {
    const a = nums(all(old)).split(" "), b = nums(all(now)).split(" ");
    const gone = a.filter((x) => { const i = b.indexOf(x); if (i < 0) return true; b.splice(i, 1); return false; });
    errs.push(`numbers changed: missing ${JSON.stringify(gone.slice(0, 8))}, added ${JSON.stringify(b.slice(0, 8))}`);
  }
  if (links(all(old)) !== links(all(now))) errs.push("links changed");
  const ob = blocks(old.body), nb = blocks(now.body);
  if (ob.length !== nb.length) errs.push(`paragraph count changed: ${ob.length} -> ${nb.length}`);
  else ob.forEach((b, i) => { if (kind(b) !== kind(nb[i])) errs.push(`block ${i + 1} changed type or heading: "${b.slice(0, 50)}"`); else if (kind(b) === "table" && (nums(b) !== nums(nb[i]) || links(b) !== links(nb[i]) || b.split("\n").length !== nb[i].split("\n").length)) errs.push(`table ${i + 1}: only wording may change (same rows, numbers and links)`); });
  const of = old.faqs ?? [], nf = now.faqs ?? [];
  if (of.length !== nf.length || of.some((q, i) => (q.q ?? q.question) !== (nf[i].q ?? nf[i].question))) errs.push("FAQ questions changed (keep them)");
  // A real change of voice, not a touch-up: at least MIN_CHANGE of the body's words reworded.
  const share = changedShare(old.body ?? "", now.body ?? "");
  if (share < MIN_CHANGE) errs.push(`only ${Math.round(share * 100)}% of the wording changed: aim for a noticeably warmer voice (at least ${MIN_CHANGE * 100}%)`);
  if (errs.length) { bad++; console.log(`✗ ${f}\n  ${errs.join("\n  ")}`); continue; }
  const replacements = [];
  ob.forEach((b, i) => b !== nb[i] && replacements.push({ from: b, to: nb[i] }));
  if ((old.summary ?? "") !== (now.summary ?? "")) replacements.push({ from: old.summary, to: now.summary });
  of.forEach((q, i) => { const a = q.a ?? q.answer, b = nf[i].a ?? nf[i].answer; if (a !== b) replacements.push({ from: a, to: b }); });
  if (!replacements.length) { console.log(`- ${f}: no wording changes`); continue; }
  const out = `src/content/updates/${DATE}-voice-${f}`;
  writeFileSync(new URL(out, root), JSON.stringify({ article: f.replace(/\.json$/, ""), date: DATE, voice: true, note: "Warmer, friendlier wording; same facts and figures.", replacements }, null, 2) + "\n");
  console.log(`✓ ${f}: ${Math.round(share * 100)}% reworded, ${replacements.length} passages -> ${out}`);
}
process.exit(bad ? 1 : 0);
