// Loads written drafts from src/content into the database on each start.
// Never overwrites anything edited in the admin and never publishes (cities/countries keep their status). A draft that was
// never saved in the admin is refreshed whenever its JSON changes.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const root = new URL("../src/content/", import.meta.url);
const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, root)));
const listJson = (dir) => (existsSync(new URL(dir, root)) ? readdirSync(new URL(dir, root)).filter((f) => f.endsWith(".json")) : []);
const sourceRows = (sources, link) =>
  (sources ?? []).map((s) => ({ ...link, title: s.title, publisher: s.publisher || new URL(s.url).hostname, url: s.url, sourceType: s.sourceType, accessedOn: new Date(s.accessedOn) }));

// Fingerprint of a city/country page's text. Keys are sorted because Postgres JSONB reorders them.
// Browsers send textarea line breaks as CRLF, so saving in the admin without editing must not count as an edit.
const stable = (v) =>
  typeof v === "string"
    ? v.replace(/\r\n?/g, "\n").trim()
    : v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])]))
      : v;
const destSig = (body, metaTitle, metaDescription) =>
  createHash("sha256").update(JSON.stringify([stable(body ?? null), stable(metaTitle ?? ""), stable(metaDescription ?? "")])).digest("hex");
// Fingerprints of the texts first imported (before the fact-check pass), to tell untouched pages from ones edited in the admin.
const baseline = existsSync(new URL("destinations-baseline.json", root)) ? readJson("destinations-baseline.json") : {};

/**
 * Load or refresh one city/country. A page whose text is still exactly what was last imported takes the new JSON
 * (whether draft or published); a page edited in the admin is never touched.
 */
async function importDestination(prisma, model, kind, c, bodyKey, isEmpty, extraLink) {
  const row = await prisma[model].findUnique({ where: { slug: c.slug }, include: { sources: true } });
  if (!row) return false;
  const next = destSig(c[bodyKey], c.metaTitle, c.metaDescription);
  const current = destSig(row[bodyKey], row.metaTitle, row.metaDescription);
  if (row.importedSig === next) return false; // already current
  const empty = isEmpty(row);
  const lastImported = row.importedSig ?? baseline[`${kind}/${c.slug}`];
  const untouched = empty || (lastImported && current === lastImported);
  if (!untouched) {
    if (row.importedSig === null && lastImported) console.log(`Kept admin edits on ${kind}/${c.slug}; the corrected file was not applied.`);
    return false;
  }
  await prisma[model].update({
    where: { id: row.id },
    data: { [bodyKey]: c[bodyKey], metaTitle: c.metaTitle, metaDescription: c.metaDescription, snapshot: { ...(row.snapshot ?? {}), ...(c.snapshot ?? {}) }, importedSig: next },
  });
  await prisma.source.deleteMany({ where: { [extraLink]: row.id } });
  await prisma.source.createMany({ data: sourceRows(c.sources, { [extraLink]: row.id }) });
  return true;
}

const isVerified = (a) => a.factCheck?.result === "PASS" && !(a.factCheck.unresolved ?? []).length;

function articleBrief(item, a) {
  const notes = (a.factCheckNotes ?? []).map((n) => `- ${n}`);
  return [
    ...(isVerified(a)
      ? [`FACT-CHECKED ${a.factCheck.checkedOn} by an independent verification pass: every figure was re-checked against its source.`, ...(notes.length ? ["Notes:", ...notes] : []), ""]
      : notes.length ? ["FACT-CHECK FIRST (written from official sources; verify these before publishing):", ...notes, ""] : []),
    item ? `ANGLE: ${item.angle}` : "",
    "BEFORE PUBLISHING: add a featured image (your own or licensed).",
  ].filter(Boolean).join("\n");
}

export async function importContent(prisma) {
  const counts = { articles: 0, sections: 0, countries: 0, cities: 0, failed: [] };
  const roadmap = existsSync(new URL("roadmap.json", root)) ? readJson("roadmap.json") : [];

  // Guides (articles/) and news stories (news/): both become Article drafts; news stories are flagged isNews.
  const files = [...listJson("articles/").map((f) => `articles/${f}`), ...listJson("news/").map((f) => `news/${f}`)];
  for (const f of files) {
    try {
      await importArticle(prisma, f, roadmap, counts);
    } catch (e) {
      // One bad file must not stop the others: record it and carry on.
      counts.failed.push({ file: f, error: String(e?.message ?? e).split("\n").filter(Boolean).slice(-1)[0]?.slice(0, 300) ?? "unknown error" });
      console.error(`[import] ${f} failed:`, e?.message ?? e);
    }
  }
  // A news draft whose file was removed (dropped before publishing) is archived, as long as nobody has edited it.
  const newsSlugs = listJson("news/").map((f) => readJson(`news/${f}`).slug);
  const dropped = await prisma.article.findMany({ where: { isNews: true, status: "DRAFT", slug: { notIn: newsSlugs }, revisions: { none: {} } }, select: { id: true } });
  if (dropped.length) await prisma.article.updateMany({ where: { id: { in: dropped.map((d) => d.id) } }, data: { status: "ARCHIVED" } });
  return importRest(prisma, counts);
}

async function importArticle(prisma, f, roadmap, counts) {
  {
    const a = readJson(f);
    const isNews = f.startsWith("news/");
    const item = isNews ? undefined : roadmap.find((r) => r.n === a.n);
    const existing = await prisma.article.findFirst({ where: { pillar: a.pillar, slug: a.slug }, include: { sources: true, keyword: true } });
    const verified = isVerified(a);
    const emptyDraft = existing && existing.status === "DRAFT" && !existing.body.trim();
    // A draft nobody has saved in the admin takes the latest version of its JSON (rewrites, fact-check fixes).
    const changed = existing && (existing.title !== a.title || existing.body !== a.body || existing.metaTitle !== a.metaTitle || (verified && !existing.factCheckedAt));
    const refresh = changed && existing.status === "DRAFT" && (await prisma.revision.count({ where: { articleId: existing.id } })) === 0;
    if (existing && !emptyDraft && !refresh) return; // edited, in workflow or already current: leave alone
    const data = {
      title: a.title, metaTitle: a.metaTitle, metaDescription: a.metaDescription, summary: a.summary, body: a.body,
      faqs: a.faqs, hasImmigrationInfo: Boolean(a.hasImmigrationInfo), brief: articleBrief(item, a), isNews,
      ...(verified ? { factCheckedAt: new Date(a.factCheck.checkedOn), factCheckedBy: "Independent verification pass" } : {}),
    };
    const article = existing
      ? await prisma.article.update({ where: { id: existing.id }, data })
      : await prisma.article.create({ data: { ...data, pillar: a.pillar, slug: a.slug, status: "DRAFT" } });
    if (refresh) await prisma.source.deleteMany({ where: { articleId: article.id } });
    if (refresh || !existing?.sources.length) await prisma.source.createMany({ data: sourceRows(a.sources, { articleId: article.id }) });
    const kw = (a.primaryKeyword ?? "").toLowerCase();
    if (existing?.keyword) await prisma.keywordTarget.update({ where: { id: existing.keyword.id }, data: { secondary: a.secondaryKeywords ?? [] } });
    else if (kw && !(await prisma.keywordTarget.findUnique({ where: { keyword: kw } }))) {
      await prisma.keywordTarget.create({ data: { keyword: kw, market: item?.market ?? "GLOBAL", intent: item?.intent ?? "informational", articleId: article.id, secondary: a.secondaryKeywords ?? [] } });
    }
    counts.articles++;
  }
}

async function importRest(prisma, counts) {
  if (existsSync(new URL("sections.json", root))) {
    for (const s of readJson("sections.json")) {
      const hub = await prisma.pillarHub.findUnique({ where: { pillar: s.pillar } });
      if (!hub || hub.intro.trim()) continue;
      await prisma.pillarHub.update({ where: { pillar: s.pillar }, data: { intro: s.intro, metaTitle: s.metaTitle, metaDescription: s.metaDescription } });
      counts.sections++;
    }
  }

  for (const f of listJson("countries/")) {
    const c = readJson(`countries/${f}`);
    if (await importDestination(prisma, "country", "countries", c, "overview", (r) => !r.overview?.trim(), "countryId")) counts.countries++;
  }

  for (const f of listJson("cities/")) {
    const c = readJson(`cities/${f}`);
    const empty = (r) => !(r.guide && Object.values(r.guide).some((v) => typeof v === "string" && v.trim()));
    if (await importDestination(prisma, "city", "cities", c, "guide", empty, "cityId")) counts.cities++;
  }
  return counts;
}

/**
 * Service directory listings from src/content/providers/*.json.
 * New slugs are created; rows nobody has edited in admin take the file's latest text;
 * rows edited in admin are left alone, and slugs deleted in admin are never re-created.
 */
export async function importProviders(prisma) {
  const files = listJson("providers/");
  if (!files.length) return { created: 0, updated: 0 };
  const deleted = new Set(
    (await prisma.auditLog.findMany({ where: { action: "provider.delete" }, select: { diff: true } }))
      .map((r) => r.diff?.slug)
      .filter(Boolean),
  );
  const edited = new Set((await prisma.auditLog.findMany({ where: { action: "provider.save" }, select: { entityId: true } })).map((r) => r.entityId));
  let created = 0, updated = 0;
  for (const f of files) {
    for (const p of readJson(`providers/${f}`)) {
      if (deleted.has(p.slug) || p.factCheck?.result !== "PASS") continue; // only independently re-checked listings
      const data = {
        name: p.name, category: p.category, countries: p.countries, summary: p.summary, website: p.website,
        verification: p.verification, verifiedOn: p.verifiedOn ? new Date(p.verifiedOn) : null, sortOrder: p.sortOrder ?? 0,
      };
      const row = await prisma.serviceProvider.findUnique({ where: { slug: p.slug }, select: { id: true } });
      if (!row) {
        await prisma.serviceProvider.create({ data: { ...data, slug: p.slug, published: true } });
        created++;
      } else if (!edited.has(row.id)) {
        await prisma.serviceProvider.update({ where: { id: row.id }, data });
        updated++;
      }
    }
  }
  return { created, updated };
}

const ECB_URL = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
const RATE_CURRENCIES = ["GBP", "EUR", "CAD", "AUD", "SGD", "INR"];

function parseEcb(xml) {
  const time = /time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml)?.[1];
  const eur = { EUR: 1 };
  for (const m of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) eur[m[1]] = Number(m[2]);
  return time && eur.USD ? { time, eur } : null;
}

/**
 * Exchange rates for the tools: the ECB's euro reference rates, stored as USD cross rates
 * (USD→X = EUR→X ÷ EUR→USD). Fetched on each deploy; falls back to the committed snapshot.
 * AED uses the dirham's fixed rate to the US dollar, from src/content/costs/_aed-peg.json when it has been sourced.
 */
export async function importRates(prisma) {
  let parsed = null;
  try {
    const res = await fetch(ECB_URL, { signal: AbortSignal.timeout(8000) });
    if (res.ok) parsed = parseEcb(await res.text());
  } catch {}
  let source = "European Central Bank euro reference rates, USD cross rates";
  if (!parsed) {
    const snap = new URL("costs/_ecb-snapshot.xml", root);
    if (existsSync(snap)) parsed = parseEcb(readFileSync(snap, "utf8"));
    source += " (snapshot)";
  }
  const rows = [];
  if (parsed) {
    const asOf = new Date(`${parsed.time}T00:00:00Z`);
    for (const q of RATE_CURRENCIES) {
      if (parsed.eur[q]) rows.push({ base: "USD", quote: q, rate: (parsed.eur[q] / parsed.eur.USD).toFixed(8), asOf, source, sourceUrl: ECB_URL });
    }
  }
  if (existsSync(new URL("costs/_aed-peg.json", root))) {
    const peg = readJson("costs/_aed-peg.json");
    if (peg.rate && peg.sourceUrl && peg.factCheck?.result === "PASS") {
      rows.push({ base: "USD", quote: "AED", rate: Number(peg.rate).toFixed(8), asOf: new Date(`${peg.retrievedOn ?? "2026-12-21"}T00:00:00Z`), source: peg.sourceName, sourceUrl: peg.sourceUrl });
    }
  }
  if (!rows.length) return { rates: 0 };
  const r = await prisma.exchangeRate.createMany({ data: rows, skipDuplicates: true });
  return { rates: r.count };
}

/**
 * Official cost figures from src/content/costs/{city-slug}.json (files starting with "_" are not cities).
 * Only independently re-checked entries (factCheck PASS) are imported, as VERIFIED.
 * Figures entered in the admin (createdById set) always win; an imported figure whose value or
 * period changes replaces the previous imported one, which is retired and linked via supersedesId.
 */
export async function importCosts(prisma) {
  const counts = { created: 0, updated: 0, skipped: 0 };
  const defs = new Map((await prisma.costItemDefinition.findMany({ select: { id: true, key: true } })).map((d) => [d.key, d.id]));
  for (const f of listJson("costs/").filter((n) => !n.startsWith("_"))) {
    const city = await prisma.city.findUnique({ where: { slug: f.replace(/\.json$/, "") }, select: { id: true } });
    if (!city) continue;
    for (const c of readJson(`costs/${f}`)) {
      const definitionId = defs.get(c.key);
      if (!definitionId || c.factCheck?.result !== "PASS") { counts.skipped++; continue; }
      const current = await prisma.costItem.findMany({ where: { cityId: city.id, definitionId, status: "VERIFIED" } });
      if (current.some((x) => x.createdById)) { counts.skipped++; continue; }
      const data = {
        value: c.value, valueLow: c.valueLow ?? null, valueHigh: c.valueHigh ?? null, currencyCode: c.currency,
        sourceType: c.sourceType ?? "OFFICIAL", sourceName: c.sourceName, sourceUrl: c.sourceUrl,
        referencePeriod: c.referencePeriod, retrievedOn: new Date(c.retrievedOn), method: c.method,
      };
      const same = current.find((x) => Number(x.value) === Number(c.value) && x.referencePeriod === c.referencePeriod && x.currencyCode === c.currency);
      if (same) {
        await prisma.costItem.update({ where: { id: same.id }, data });
        counts.updated++;
        continue;
      }
      await prisma.costItem.create({
        data: { ...data, definitionId, cityId: city.id, status: "VERIFIED", verifiedAt: new Date(c.factCheck.checkedOn), supersedesId: current[0]?.id ?? null },
      });
      if (current.length) await prisma.costItem.updateMany({ where: { id: { in: current.map((x) => x.id) } }, data: { status: "RETIRED" } });
      counts.created++;
    }
  }
  return counts;
}

/**
 * The figure register (src/content/figures/*.json): which numbers in each article can go out of date and when to
 * check them. The files are the source of truth, so each article's register is replaced on every start.
 */
export async function importFigures(prisma) {
  const counts = { articles: 0, figures: 0, missingArticle: 0 };
  for (const f of listJson("figures/")) {
    const r = readJson(`figures/${f}`);
    if (!existsSync(new URL(`articles/${f}`, root))) { counts.missingArticle++; continue; }
    const a = readJson(`articles/${f}`);
    const article = await prisma.article.findFirst({ where: { pillar: a.pillar, slug: a.slug }, select: { id: true } });
    if (!article) { counts.missingArticle++; continue; }
    const rows = (r.figures ?? []).map((x) => ({
      articleId: article.id, label: x.label, quote: x.quote, value: String(x.value), asOf: new Date(x.asOf),
      sourceUrl: x.sourceUrl || null, cadence: x.cadence, nextCheck: new Date(x.nextCheck), why: x.why,
    }));
    await prisma.$transaction([
      prisma.trackedFigure.deleteMany({ where: { articleId: article.id } }),
      prisma.trackedFigure.createMany({ data: rows }),
    ]);
    counts.articles++;
    counts.figures += rows.length;
  }
  return counts;
}

/**
 * Corrections to published articles from the monthly figure refresh (src/content/updates/*.json):
 *   { "article": "<n>-<slug>", "date": "YYYY-MM-DD", "note": "...", "replacements": [{ "from": "...", "to": "..." }],
 *     "addSources": [ { title, publisher, url, sourceType, accessedOn } ], "linksOnly"?: true, "voice"?: true }
 * "voice" updates (wording only, the same facts: the December 2026 warmer voice) apply paragraph by paragraph: a
 * paragraph the owner has edited keeps the owner's text, the rest take the new wording, and no dates move.
 * Drafts take fixes from their article JSON instead, so only articles past draft are touched. An update is applied
 * once (recorded as a revision), only if every "from" text is still in the article exactly; if the owner has edited one of those sentences,
 * nothing is changed and the update is reported as skipped (the figures stay due on the dashboard).
 * The text before the change is kept as a revision.
 */
export async function importUpdates(prisma) {
  const counts = { applied: 0, alreadyApplied: 0, skipped: [] };
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!admin) return { ...counts, skipped: ["no admin account yet: updates wait until one exists"] };
  for (const f of listJson("updates/").sort()) {
    const u = readJson(`updates/${f}`);
    if (u.comparison) {
      const r = await applyComparisonUpdate(prisma, f, u, admin.id);
      if (r === "applied") counts.applied++;
      else if (r === "already") counts.alreadyApplied++;
      else if (r) counts.skipped.push(r);
      continue;
    }
    if (!existsSync(new URL(`articles/${u.article}.json`, root))) { counts.skipped.push(`${f}: no article ${u.article}`); continue; }
    const a = readJson(`articles/${u.article}.json`);
    const row = await prisma.article.findFirst({ where: { pillar: a.pillar, slug: a.slug } });
    if (!row || row.status === "DRAFT") continue;
    const reps = u.replacements ?? [];
    const fields = { body: row.body, summary: row.summary ?? "", metaDescription: row.metaDescription ?? "" };
    let faqs = Array.isArray(row.faqs) ? row.faqs : [];
    const where = (text) => Object.keys(fields).find((k) => fields[k].includes(text)) ?? (JSON.stringify(faqs).includes(JSON.stringify(text).slice(1, -1)) ? "faqs" : null);
    // Each applied update leaves a revision whose note starts with its file name, so it is never applied twice.
    if (await prisma.revision.count({ where: { articleId: row.id, note: { startsWith: `Figure update ${f}` } } })) { counts.alreadyApplied++; continue; }
    // Already in the text (e.g. the draft took the same change from its article file before it was published).
    if (reps.length && reps.every((r) => !where(r.from) && where(r.to))) { counts.alreadyApplied++; continue; }
    const voice = u.voice === true;
    const missing = reps.filter((r) => !where(r.from));
    if (missing.length && !voice) { counts.skipped.push(`${f}: text edited in admin, ${missing.length} change(s) not found`); continue; }
    if (voice && missing.length === reps.length) { counts.skipped.push(`${f}: every paragraph edited in admin or already reworded`); continue; }
    if (voice && missing.length) counts.skipped.push(`${f}: ${missing.length} of ${reps.length} paragraphs kept as edited in admin`);
    for (const r of reps.filter((x) => where(x.from))) {
      const k = where(r.from);
      // Already replaced by an earlier change (the same passage appeared twice): nothing left to do.
      if (!k) continue;
      if (k === "faqs") faqs = faqs.map((q) => Object.fromEntries(Object.entries(q).map(([key, v]) => [key, typeof v === "string" ? v.split(r.from).join(r.to) : v])));
      else fields[k] = fields[k].split(r.from).join(r.to);
    }
    const date = new Date(u.date);
    await prisma.$transaction(async (tx) => {
      // "linksOnly" updates (new internal links, no facts changed) keep the article's Last updated and fact-checked dates.
      const linksOnly = u.linksOnly === true || voice;
      await tx.revision.create({ data: { articleId: row.id, body: row.body, title: row.title, substantive: !linksOnly, createdById: admin.id, note: `Figure update ${f} (text before the change): ${voice ? "Wording update, same facts. " : ""}${u.note ?? ""}` } });
      await tx.article.update({ where: { id: row.id }, data: { ...fields, faqs, ...(linksOnly ? {} : { lastSubstantiveAt: date, factCheckedAt: date }) } });
      const have = new Set((await tx.source.findMany({ where: { articleId: row.id }, select: { url: true } })).map((s) => s.url));
      const add = sourceRows((u.addSources ?? []).filter((s) => !have.has(s.url)), { articleId: row.id });
      if (add.length) await tx.source.createMany({ data: add });
    });
    counts.applied++;
  }
  return counts;
}

/**
 * The same figure update for a city comparison ({ "comparison": "<slug>", ... } in src/content/updates/). Drafts nobody
 * has saved in the admin take the comparison file's text instead, so only published or admin-saved pages are touched.
 * Applied once (an audit entry records the file name), only if every "from" text is still on the page; it moves the
 * page's "Last updated" date. If the owner changed one of those sentences, nothing is changed and it is reported.
 */
async function applyComparisonUpdate(prisma, f, u, adminId) {
  const row = await prisma.comparison.findUnique({ where: { slug: u.comparison } });
  if (!row) return `${f}: no comparison ${u.comparison} yet`;
  const saved = await prisma.auditLog.count({ where: { action: "comparison.save", entityId: row.id } });
  if (row.status === "DRAFT" && !saved) return null;
  if (await prisma.auditLog.count({ where: { action: "comparison.figure-update", entityId: row.id, diff: { path: ["file"], equals: f } } })) return "already";
  const sections = { ...(row.sections ?? {}) };
  const fields = { verdict: row.verdict ?? "", metaDescription: row.metaDescription ?? "" };
  const where = (text) => Object.keys(fields).find((k) => fields[k].includes(text)) ?? Object.keys(sections).find((k) => typeof sections[k] === "string" && sections[k].includes(text));
  const reps = u.replacements ?? [];
  const missing = reps.filter((r) => !where(r.from));
  if (missing.length) return `${f}: text edited in admin, ${missing.length} change(s) not found`;
  for (const r of reps) {
    const k = where(r.from);
    if (k in fields) fields[k] = fields[k].split(r.from).join(r.to);
    else sections[k] = sections[k].split(r.from).join(r.to);
  }
  const date = new Date(u.date);
  await prisma.$transaction(async (tx) => {
    await tx.comparison.update({ where: { id: row.id }, data: { ...fields, sections, lastSubstantiveAt: date } });
    const have = new Set((await tx.source.findMany({ where: { comparisonId: row.id }, select: { url: true } })).map((s) => s.url));
    const add = sourceRows((u.addSources ?? []).filter((s) => !have.has(s.url)), { comparisonId: row.id });
    if (add.length) await tx.source.createMany({ data: add });
    await tx.auditLog.create({ data: { userId: adminId, action: "comparison.figure-update", entityType: "Comparison", entityId: row.id, diff: { file: f, note: u.note ?? "", before: { verdict: row.verdict, sections: row.sections, metaDescription: row.metaDescription } } } });
  });
  return "applied";
}

/**
 * City-vs-city comparisons from src/content/comparisons/*.json. Only independently checked files (factCheck PASS)
 * are loaded, always as drafts. A comparison saved in the admin is never touched; an unsaved draft takes the
 * file's latest text.
 */
export async function importComparisons(prisma) {
  const counts = { created: 0, updated: 0 };
  const edited = new Set((await prisma.auditLog.findMany({ where: { action: "comparison.save" }, select: { entityId: true } })).map((r) => r.entityId));
  for (const f of listJson("comparisons/")) {
    const c = readJson(`comparisons/${f}`);
    if (!isVerified(c)) continue;
    const [a, b] = await Promise.all([prisma.city.findUnique({ where: { slug: c.cityA } }), prisma.city.findUnique({ where: { slug: c.cityB } })]);
    if (!a || !b) continue;
    const existing = await prisma.comparison.findUnique({ where: { slug: c.slug } });
    if (existing && (existing.status !== "DRAFT" || edited.has(existing.id))) continue;
    const data = { verdict: c.verdict, sections: c.sections, metaTitle: c.metaTitle, metaDescription: c.metaDescription };
    const same = (x) => JSON.stringify(stable({ v: x.verdict ?? "", s: x.sections ?? null, t: x.metaTitle ?? "", d: x.metaDescription ?? "" }));
    if (existing && same(existing) === same(data)) continue;
    const row = existing
      ? await prisma.comparison.update({ where: { id: existing.id }, data })
      : await prisma.comparison.create({ data: { ...data, slug: c.slug, cityAId: a.id, cityBId: b.id, status: "DRAFT" } });
    await prisma.source.deleteMany({ where: { comparisonId: row.id } });
    await prisma.source.createMany({ data: sourceRows(c.sources, { comparisonId: row.id }) });
    const kw = (c.primaryKeyword ?? "").toLowerCase();
    if (kw && !(await prisma.keywordTarget.findUnique({ where: { keyword: kw } })) && !(await prisma.keywordTarget.findUnique({ where: { comparisonId: row.id } }))) {
      await prisma.keywordTarget.create({ data: { keyword: kw, market: c.market ?? "GLOBAL", intent: "commercial-investigation", comparisonId: row.id, secondary: c.secondaryKeywords ?? [] } });
    }
    existing ? counts.updated++ : counts.created++;
  }
  return counts;
}

/**
 * Title rewrites (src/content/titles.json: { titles: { "<n>-<slug>": { from, to, draftsOnly? } } }; from may list
 * several earlier titles; draftsOnly leaves published articles alone; "published": { from, to } is used instead for a
 * published article whose live title differs from the draft's). Drafts nobody has edited
 * already take the new title from their article file; this covers drafts the owner has edited (e.g. added images)
 * and published articles. A title is changed only while it is still exactly "from", so a title the owner rewrote in
 * the admin is kept. The URL never changes. For a published article the old title is kept as a revision; its
 * "Last updated" date does not move, because no facts changed. Archived articles are left alone.
 */
export async function importTitles(prisma) {
  const counts = { renamed: 0, kept: 0 };
  if (!existsSync(new URL("titles.json", root))) return counts;
  const { titles = {} } = readJson("titles.json");
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  for (const [file, entry] of Object.entries(titles)) {
    if (!existsSync(new URL(`articles/${file}.json`, root))) continue;
    const a = readJson(`articles/${file}.json`);
    const row = await prisma.article.findFirst({ where: { pillar: a.pillar, slug: a.slug }, select: { id: true, title: true, status: true, body: true } });
    if (!row || row.status === "ARCHIVED") continue;
    // A published guide can carry its own rewrite ("published": { from, to }) when its live title differs from the draft's.
    const { from, to } = row.status === "PUBLISHED" && entry.published ? entry.published : entry;
    if (!from || !to || row.title === to) continue;
    if (entry.draftsOnly && row.status === "PUBLISHED") continue; // a draft-only rewrite leaves live titles alone
    if (![from].flat().includes(row.title)) { counts.kept++; continue; }
    if (row.status === "PUBLISHED" && !admin) continue; // the revision needs an author: wait until an admin exists
    await prisma.$transaction(async (tx) => {
      if (row.status === "PUBLISHED")
        await tx.revision.create({ data: { articleId: row.id, body: row.body, title: row.title, substantive: false, createdById: admin.id, note: "Title update (title before the change)" } });
      await tx.article.update({ where: { id: row.id }, data: { title: to } });
    });
    counts.renamed++;
  }
  return counts;
}
