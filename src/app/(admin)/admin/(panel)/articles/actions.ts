"use server";

import { redirect } from "next/navigation";
import type { ContentStatus, Pillar, SourceType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, bool, countInternalLinks, json, optStr, reviewByFrom, SLUG_RE, str } from "@/lib/admin";
import { slugify } from "@/lib/markdown";
import { MIN_ARTICLES_FOR_HUB, MIN_ARTICLE_WORDS, PILLARS, pillarInfo } from "@/lib/site";

type SourceRow = { title: string; publisher: string; url: string; sourceType: string; accessedOn: string };
type FaqRow = { q: string; a: string };

function fail(id: string | null, msg: string): never {
  redirect(`/admin/articles/${id ?? "new"}/?error=${encodeURIComponent(msg)}`);
}

/** Checks a page must pass before it can be published (Phase 3 §9.2). */
async function publishProblems(articleId: string): Promise<string[]> {
  const a = await prisma.article.findUnique({ where: { id: articleId }, include: { sources: true, keyword: true, featuredImage: { select: { alt: true } } } });
  if (!a) return ["Article not found"];
  const p: string[] = [];
  if (!a.keyword) p.push("primary keyword");
  if (!a.metaTitle || a.metaTitle.length > 60) p.push("meta title (1–60 characters)");
  if (!a.metaDescription || a.metaDescription.length > 155) p.push("meta description (1–155 characters)");
  if (a.sources.length < 3) p.push(`at least 3 sources (has ${a.sources.length})`);
  else if (a.sources.filter((s) => s.sourceType === "OFFICIAL").length < 2) p.push("at least 2 official sources");
  if (!a.factCheckedAt) p.push("your fact-check confirmation (tick the box in the Fact-check panel)");
  if (!a.featuredImage) p.push("a featured image");
  else if (!a.featuredImage.alt.trim()) p.push("alt text on the featured image");
  if (countInternalLinks(a.body) < 3) p.push("at least 3 internal links in the body");
  const words = a.body.split(/\s+/).filter(Boolean).length;
  if (words < MIN_ARTICLE_WORDS) p.push(`a fuller body (${words} of at least ${MIN_ARTICLE_WORDS} words)`);
  return p;
}

/** Byline used when no named author/reviewer is set: the site's editorial team (an organisation, not an invented person). */
async function editorialTeamId() {
  const t = await prisma.author.upsert({
    where: { slug: "plantorelocate-editorial-team" },
    update: {},
    create: {
      slug: "plantorelocate-editorial-team",
      name: "PlanToRelocate Editorial Team",
      role: "Research and editorial team",
      bio: "Guides by the PlanToRelocate editorial team are researched from official sources such as government statistics agencies, tax authorities and regulators. Every figure is dated and sourced, and we correct errors openly. Read our editorial and fact-checking policies for how we work.",
      expertise: ["cost of living", "relocation", "housing"],
    },
  });
  return t.id;
}

/** Draft → live in one step: fills the byline if empty, runs the publish checks, publishes, and opens the section once it has enough articles. */
async function publishNow(id: string, userId: string) {
  const a = await prisma.article.findUnique({ where: { id } });
  if (!a) fail(id, "Not found");
  if (!a.authorId || !a.reviewerId) {
    const team = await editorialTeamId();
    await prisma.article.update({ where: { id }, data: { authorId: a.authorId ?? team, reviewerId: a.reviewerId ?? a.authorId ?? team } });
  }
  const problems = await publishProblems(id);
  if (problems.length) fail(id, `Saved as a draft. Before publishing, add: ${problems.join(", ")}`);
  const now = new Date();
  await prisma.article.update({
    where: { id },
    data: {
      status: "PUBLISHED",
      publishedAt: a.publishedAt ?? now,
      lastSubstantiveAt: a.lastSubstantiveAt ?? now,
      reviewBy: reviewByFrom(now, a.hasImmigrationInfo ? 1 : 6),
    },
  });
  await audit(userId, "article.publish", "Article", id);

  // Open the section automatically once it has enough published articles and an intro.
  let note = "";
  const hub = await prisma.pillarHub.findUnique({ where: { pillar: a.pillar } });
  if (hub && !hub.published && hub.intro?.trim()) {
    const n = await prisma.article.count({ where: { pillar: a.pillar, status: "PUBLISHED" } });
    if (n >= MIN_ARTICLES_FOR_HUB) {
      await prisma.pillarHub.update({ where: { pillar: a.pillar }, data: { published: true } });
      await audit(userId, "section.autopublish", "PillarHub", a.pillar);
      note = ` The ${pillarInfo(a.pillar).title} section is now live too.`;
    } else {
      note = ` ${n} of ${MIN_ARTICLES_FOR_HUB} articles published in ${pillarInfo(a.pillar).title}; the section goes live at ${MIN_ARTICLES_FOR_HUB}.`;
    }
  }
  redirect(`/admin/articles/${id}/?ok=${encodeURIComponent(`Published.${note}`)}`);
}

export async function saveArticle(fd: FormData) {
  const user = await requireUser();
  const id = optStr(fd, "id");
  const title = str(fd, "title");
  const pillar = str(fd, "pillar") as Pillar;
  const slug = str(fd, "slug") || slugify(title);
  if (!title) fail(id, "Title is required");
  if (!PILLARS.some((p) => p.pillar === pillar)) fail(id, "Choose a section");
  if (!SLUG_RE.test(slug)) fail(id, "Slug can only use lowercase letters, numbers and hyphens");

  const existing = id ? await prisma.article.findUnique({ where: { id } }) : null;
  if (existing && user.role === "WRITER" && existing.status !== "DRAFT") fail(id, "Writers can only edit drafts");
  const clash = await prisma.article.findFirst({ where: { pillar, slug, ...(id ? { id: { not: id } } : {}) } });
  if (clash) fail(id, "Another article in this section already uses that slug");

  const keyword = str(fd, "primaryKeyword").toLowerCase();
  if (keyword) {
    const owner = await prisma.keywordTarget.findUnique({ where: { keyword } });
    if (owner && owner.articleId !== id) fail(id, `The keyword "${keyword}" is already assigned to another page`);
  }

  const sources = json<SourceRow[]>(fd, "sources", []).filter((s) => s.title && s.url);
  const faqs = json<FaqRow[]>(fd, "faqs", []).filter((f) => f.q && f.a);
  const substantive = bool(fd, "substantive");
  const data = {
    pillar,
    slug,
    title,
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
    summary: optStr(fd, "summary"),
    body: str(fd, "body"),
    brief: optStr(fd, "brief"),
    // Fact-check confirmation: stamped when ticked, cleared when unticked. Writers can't confirm.
    ...(can.review(user.role)
      ? fd.get("factChecked")
        ? existing?.factCheckedAt ? {} : { factCheckedAt: new Date(), factCheckedBy: user.email ?? user.id }
        : { factCheckedAt: null, factCheckedBy: null }
      : {}),
    faqs: faqs.length ? faqs : undefined,
    hasImmigrationInfo: bool(fd, "hasImmigrationInfo"),
    noindex: bool(fd, "noindex"),
    adsDisabled: bool(fd, "adsDisabled"),
    authorId: optStr(fd, "authorId"),
    featuredImageId: optStr(fd, "featuredImageId"),
    reviewerId: optStr(fd, "reviewerId"),
    cities: { set: fd.getAll("cityIds").map((v) => ({ id: String(v) })) },
    countries: { set: fd.getAll("countryIds").map((v) => ({ id: String(v) })) },
  };

  const article = existing
    ? await prisma.article.update({
        where: { id: existing.id },
        data: { ...data, ...(substantive && existing.status === "PUBLISHED" ? { lastSubstantiveAt: new Date() } : {}) },
      })
    : await prisma.article.create({ data: { ...data, cities: { connect: data.cities.set }, countries: { connect: data.countries.set } } });

  // Sources: replace the set.
  await prisma.source.deleteMany({ where: { articleId: article.id } });
  if (sources.length)
    await prisma.source.createMany({
      data: sources.map((s) => ({
        articleId: article.id,
        title: s.title,
        publisher: s.publisher || new URL(s.url).hostname,
        url: s.url,
        sourceType: (["OFFICIAL", "THIRD_PARTY", "OWN_RESEARCH"].includes(s.sourceType) ? s.sourceType : "OFFICIAL") as SourceType,
        accessedOn: s.accessedOn ? new Date(s.accessedOn) : new Date(),
      })),
    });

  // Keyword register: one keyword → one page.
  await prisma.keywordTarget.deleteMany({ where: { articleId: article.id } });
  if (keyword)
    await prisma.keywordTarget.create({
      data: { keyword, articleId: article.id, market: str(fd, "market") || "GLOBAL", intent: "informational", secondary: str(fd, "secondaryKeywords").split(",").map((s) => s.trim()).filter(Boolean) },
    });

  // Published URL changed → automatic 301.
  if (existing && existing.status === "PUBLISHED" && (existing.slug !== slug || existing.pillar !== pillar)) {
    const from = `/${pillarInfo(existing.pillar).slug}/${existing.slug}/`;
    const to = `/${pillarInfo(pillar).slug}/${slug}/`;
    await prisma.redirect.upsert({ where: { fromPath: from }, update: { toPath: to }, create: { fromPath: from, toPath: to, auto: true } });
    await prisma.redirect.updateMany({ where: { toPath: from }, data: { toPath: to } }); // avoid chains
  }

  await prisma.revision.create({ data: { articleId: article.id, body: article.body, title: article.title, substantive, createdById: user.id, note: optStr(fd, "note") } });
  if (fd.get("intent") === "publish" && can.publish(user.role) && article.status !== "PUBLISHED") {
    await audit(user.id, existing ? "article.update" : "article.create", "Article", article.id);
    await publishNow(article.id, user.id);
  }
  await audit(user.id, existing ? "article.update" : "article.create", "Article", article.id);
  redirect(`/admin/articles/${article.id}/?ok=Saved`);
}

const TRANSITIONS: Record<string, { from: ContentStatus[]; to: ContentStatus; allowed: (r: Parameters<typeof can.publish>[0]) => boolean }> = {
  submit: { from: ["DRAFT", "NEEDS_REVIEW"], to: "IN_REVIEW", allowed: () => true },
  return: { from: ["IN_REVIEW", "FACT_CHECKED"], to: "DRAFT", allowed: can.review },
  factcheck: { from: ["IN_REVIEW"], to: "FACT_CHECKED", allowed: can.review },
  publish: { from: ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "NEEDS_REVIEW"], to: "PUBLISHED", allowed: can.publish },
  unpublish: { from: ["PUBLISHED"], to: "DRAFT", allowed: can.publish },
  archive: { from: ["DRAFT", "IN_REVIEW", "FACT_CHECKED", "PUBLISHED", "NEEDS_REVIEW"], to: "ARCHIVED", allowed: can.publish },
};

export async function transitionArticle(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const action = str(fd, "transition");
  const t = TRANSITIONS[action];
  const a = await prisma.article.findUnique({ where: { id } });
  if (!a || !t) fail(id, "Unknown action");
  if (!t.allowed(user.role)) fail(id, "Your role can't do that");
  if (!t.from.includes(a.status)) fail(id, `Can't ${action} an article that is ${a.status.toLowerCase().replace("_", " ")}`);
  if (t.to === "PUBLISHED") await publishNow(id, user.id);
  const now = new Date();
  await prisma.article.update({
    where: { id },
    data: {
      status: t.to,
      ...(t.to === "PUBLISHED"
        ? { publishedAt: a.publishedAt ?? now, lastSubstantiveAt: a.lastSubstantiveAt ?? now, reviewBy: reviewByFrom(now, a.hasImmigrationInfo ? 1 : 6) }
        : {}),
    },
  });
  await audit(user.id, `article.${action}`, "Article", id);
  redirect(`/admin/articles/${id}/?ok=${encodeURIComponent(`Status: ${t.to.toLowerCase().replace("_", " ")}`)}`);
}

export async function markReviewed(fd: FormData) {
  const user = await requireUser(can.review);
  const id = str(fd, "id");
  const a = await prisma.article.findUnique({ where: { id } });
  if (!a) fail(id, "Not found");
  await prisma.article.update({ where: { id }, data: { reviewBy: reviewByFrom(new Date(), a.hasImmigrationInfo ? 1 : 6) } });
  await audit(user.id, "article.reviewed", "Article", id);
  redirect(`/admin/articles/${id}/?ok=Review date reset`);
}
