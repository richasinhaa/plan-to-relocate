"use server";

import { redirect } from "next/navigation";
import type { ContentStatus, Pillar, SourceType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, bool, json, optStr, reviewByFrom, SLUG_RE, str } from "@/lib/admin";
import { slugify } from "@/lib/markdown";
import { publishArticle, publishProblems } from "@/lib/publish";
import { pingIndexNow } from "@/lib/indexnow";
import { PILLARS, pillarInfo } from "@/lib/site";

type SourceRow = { title: string; publisher: string; url: string; sourceType: string; accessedOn: string };
type FaqRow = { q: string; a: string };

function fail(id: string | null, msg: string): never {
  redirect(`/admin/articles/${id ?? "new"}/?error=${encodeURIComponent(msg)}`);
}

/** Draft → live (see src/lib/publish.ts); back to the editor with the result. */
async function publishNow(id: string, userId: string): Promise<never> {
  const r = await publishArticle(id, userId);
  if (!r.ok) fail(id, `Saved as a draft. Before publishing, add: ${r.problems.join(", ")}`);
  redirect(`/admin/articles/${id}/?ok=${encodeURIComponent(`Published.${r.note}`)}`);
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
    faqs: faqs.length ? faqs : undefined,
    hasImmigrationInfo: bool(fd, "hasImmigrationInfo"),
    isNews: bool(fd, "isNews"),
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
  if (substantive && article.status === "PUBLISHED") await pingIndexNow([`/${pillarInfo(article.pillar).slug}/${article.slug}/`]);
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
      ...(t.to === "ARCHIVED" || t.to === "DRAFT" ? { scheduledAt: null, scheduledById: null } : {}),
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

/**
 * Schedules a draft to publish by itself. "when" is the browser's local date and time (datetime-local) and "tz"
 * the browser's offset from UTC in minutes (Date.getTimezoneOffset), so the time means what the editor typed.
 * The publish checks run now too, so a schedule is only accepted for an article that could publish today.
 */
export async function scheduleArticle(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const a = await prisma.article.findUnique({ where: { id } });
  if (!a) fail(id, "Not found");
  if (a.status === "PUBLISHED" || a.status === "ARCHIVED") fail(id, `Can't schedule an article that is ${a.status.toLowerCase()}`);
  const when = str(fd, "when");
  const tz = Number(str(fd, "tz"));
  const m = when.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m || !str(fd, "tz") || !Number.isFinite(tz)) fail(id, "Pick a date and time to publish (reload the page if this keeps happening).");
  const at = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + tz * 60_000);
  if (Number.isNaN(at.getTime()) || at.getTime() < Date.now() + 60_000) fail(id, "Pick a time at least a minute from now.");
  if (at.getTime() > Date.now() + 366 * 86_400_000) fail(id, "Pick a time within the next year.");
  const problems = await publishProblems(id);
  if (problems.length) fail(id, `Not scheduled. Before publishing, add: ${problems.join(", ")}`);
  await prisma.article.update({ where: { id }, data: { scheduledAt: at, scheduledById: user.id, scheduleError: null } });
  await audit(user.id, "article.schedule", "Article", id, { at: at.toISOString() });
  redirect(`/admin/articles/${id}/?ok=${encodeURIComponent("Scheduled. It publishes by itself at the time shown.")}`);
}

export async function cancelSchedule(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  await prisma.article.update({ where: { id }, data: { scheduledAt: null, scheduledById: null, scheduleError: null } });
  await audit(user.id, "article.unschedule", "Article", id);
  redirect(`/admin/articles/${id}/?ok=${encodeURIComponent("Schedule cancelled. The article stays a draft.")}`);
}

function queueFail(msg: string): never {
  redirect(`/admin/articles/queue/?error=${encodeURIComponent(msg)}`);
}

/**
 * Bulk scheduling from the publish queue: the next "count" ready drafts, in queue order (the page sends their ids
 * in that order), one every "every" days from the start date at the chosen time of day, in the editor's time zone.
 * Each draft is checked again here; one that no longer passes is left out and named.
 */
export async function bulkSchedule(fd: FormData) {
  const user = await requireUser(can.publish);
  const ids = fd.getAll("id").map(String).filter(Boolean);
  const count = Math.floor(Number(str(fd, "count")));
  const every = Number(str(fd, "every"));
  const date = str(fd, "date").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const time = str(fd, "time").match(/^(\d{2}):(\d{2})$/);
  const tz = Number(str(fd, "tz"));
  if (!date || !time || !str(fd, "tz") || !Number.isFinite(tz)) queueFail("Pick a start date and time (reload the page if this keeps happening).");
  if (!(count >= 1 && count <= 100)) queueFail("Choose between 1 and 100 guides.");
  if (![0.5, 1, 2, 3, 7].includes(every)) queueFail("Choose how often to publish.");
  if (!ids.length) queueFail("No ready drafts to schedule.");
  const first = Date.UTC(+date[1], +date[2] - 1, +date[3], +time[1], +time[2]) + tz * 60_000;
  if (first < Date.now() + 60_000) queueFail("Pick a start time at least a minute from now.");
  const done: string[] = [];
  const skipped: string[] = [];
  for (const id of ids) {
    if (done.length >= count) break;
    const a = await prisma.article.findUnique({ where: { id }, select: { title: true, status: true, scheduledAt: true } });
    if (!a || a.scheduledAt || a.status === "PUBLISHED" || a.status === "ARCHIVED") continue;
    const problems = await publishProblems(id);
    if (problems.length) { skipped.push(a.title); continue; }
    const at = new Date(first + done.length * every * 86_400_000);
    await prisma.article.update({ where: { id }, data: { scheduledAt: at, scheduledById: user.id, scheduleError: null } });
    done.push(id);
  }
  await audit(user.id, "article.bulk-schedule", "Article", done[0] ?? "-", { ids: done, every, first: new Date(first).toISOString() });
  const msg = `Scheduled ${done.length} guide${done.length === 1 ? "" : "s"}.${skipped.length ? ` Left out (no longer ready): ${skipped.join("; ")}.` : ""}`;
  redirect(`/admin/articles/queue/?ok=${encodeURIComponent(msg)}`);
}

/** Cancels every schedule on drafts (published guides stay published). */
export async function clearAllSchedules() {
  const user = await requireUser(can.publish);
  const r = await prisma.article.updateMany({ where: { scheduledAt: { not: null }, status: { notIn: ["PUBLISHED", "ARCHIVED"] } }, data: { scheduledAt: null, scheduledById: null } });
  await audit(user.id, "article.unschedule-all", "Article", "-", { count: r.count });
  redirect(`/admin/articles/queue/?ok=${encodeURIComponent(`Cancelled ${r.count} schedule${r.count === 1 ? "" : "s"}. Those guides stay drafts.`)}`);
}
