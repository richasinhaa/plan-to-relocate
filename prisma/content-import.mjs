// Loads written drafts from src/content into the database on each start.
// Never overwrites anything edited in the admin and never publishes. A draft that was
// never saved in the admin is refreshed whenever its JSON changes.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const root = new URL("../src/content/", import.meta.url);
const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, root)));
const listJson = (dir) => (existsSync(new URL(dir, root)) ? readdirSync(new URL(dir, root)).filter((f) => f.endsWith(".json")) : []);
const sourceRows = (sources, link) =>
  (sources ?? []).map((s) => ({ ...link, title: s.title, publisher: s.publisher || new URL(s.url).hostname, url: s.url, sourceType: s.sourceType, accessedOn: new Date(s.accessedOn) }));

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
  const counts = { articles: 0, sections: 0, countries: 0, cities: 0 };
  const roadmap = existsSync(new URL("roadmap.json", root)) ? readJson("roadmap.json") : [];

  for (const f of listJson("articles/")) {
    const a = readJson(`articles/${f}`);
    const item = roadmap.find((r) => r.n === a.n);
    const existing = await prisma.article.findFirst({ where: { pillar: a.pillar, slug: a.slug }, include: { sources: true, keyword: true } });
    const verified = isVerified(a);
    const emptyDraft = existing && existing.status === "DRAFT" && !existing.body.trim();
    // A draft nobody has saved in the admin takes the latest version of its JSON (rewrites, fact-check fixes).
    const changed = existing && (existing.title !== a.title || existing.body !== a.body || existing.metaTitle !== a.metaTitle || (verified && !existing.factCheckedAt));
    const refresh = changed && existing.status === "DRAFT" && (await prisma.revision.count({ where: { articleId: existing.id } })) === 0;
    if (existing && !emptyDraft && !refresh) continue; // edited, in workflow or already current: leave alone
    const data = {
      title: a.title, metaTitle: a.metaTitle, metaDescription: a.metaDescription, summary: a.summary, body: a.body,
      faqs: a.faqs, hasImmigrationInfo: Boolean(a.hasImmigrationInfo), brief: articleBrief(item, a),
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
    const row = await prisma.country.findUnique({ where: { slug: c.slug }, include: { sources: true } });
    if (!row || row.status !== "DRAFT" || row.overview?.trim()) continue;
    await prisma.country.update({
      where: { id: row.id },
      data: { overview: c.overview, metaTitle: c.metaTitle, metaDescription: c.metaDescription, snapshot: { ...(row.snapshot ?? {}), ...(c.snapshot ?? {}) } },
    });
    if (!row.sources.length) await prisma.source.createMany({ data: sourceRows(c.sources, { countryId: row.id }) });
    counts.countries++;
  }

  for (const f of listJson("cities/")) {
    const c = readJson(`cities/${f}`);
    const row = await prisma.city.findUnique({ where: { slug: c.slug }, include: { sources: true } });
    const hasGuide = row?.guide && Object.values(row.guide).some((v) => typeof v === "string" && v.trim());
    if (!row || row.status !== "DRAFT" || hasGuide) continue;
    await prisma.city.update({
      where: { id: row.id },
      data: { guide: c.guide, metaTitle: c.metaTitle, metaDescription: c.metaDescription, snapshot: { ...(row.snapshot ?? {}), ...(c.snapshot ?? {}) } },
    });
    if (!row.sources.length) await prisma.source.createMany({ data: sourceRows(c.sources, { cityId: row.id }) });
    counts.cities++;
  }
  return counts;
}
