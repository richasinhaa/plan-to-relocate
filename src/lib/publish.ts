import { prisma } from "@/lib/db";
import { audit, reviewByFrom } from "@/lib/admin";
import { publishProblemsFor } from "@/lib/publish-checks";
import { pingIndexNow } from "@/lib/indexnow";
import { MIN_ARTICLES_FOR_HUB, pillarInfo } from "@/lib/site";

/** Byline used when no named author/reviewer is set: the site's editorial team (an organisation, not an invented person). */
export async function editorialTeamId() {
  const t = await prisma.author.upsert({
    where: { slug: "plantorelocate-editorial-team" },
    update: { isTeam: true },
    create: {
      slug: "plantorelocate-editorial-team",
      isTeam: true,
      name: "PlanToRelocate Editorial Team",
      role: "Research and editorial team",
      bio: "Guides by the PlanToRelocate editorial team are researched from official sources such as government statistics agencies, tax authorities and regulators. Every figure is dated and sourced, and we correct errors openly. Read our editorial and fact-checking policies for how we work.",
      expertise: ["cost of living", "relocation", "housing"],
    },
  });
  return t.id;
}

/** The founder, Richa Sinha: editor of every article the site writes itself (created on deploy by prisma/seed.mjs). */
export async function founderEditorId() {
  const e = await prisma.author.upsert({
    where: { slug: "richa-sinha" },
    update: {},
    create: {
      slug: "richa-sinha",
      name: "Richa Sinha",
      role: "Founder and Editor",
      bio: "Richa Sinha is the founder of PlanToRelocate and the editor of its guides and news. Every article is researched from official sources, and each figure is dated and linked to where it came from. Read our editorial and fact-checking policies for how we work.",
      expertise: ["relocation", "cost of living", "visas and work permits"],
      credentials: "Richa wears multiple hats and runs multiple businesses.",
    },
  });
  return e.id;
}

/** Checks a page must pass before it can be published (Phase 3 §9.2). A missing byline is not a problem: publishing fills it. */
export async function publishProblems(articleId: string): Promise<string[]> {
  const a = await prisma.article.findUnique({ where: { id: articleId }, include: { sources: true, keyword: true, featuredImage: { select: { alt: true } } } });
  if (!a) return ["Article not found"];
  return publishProblemsFor(a);
}

export type PublishResult = { ok: true; note: string } | { ok: false; problems: string[] };

/**
 * Draft → live in one step: fills the byline if empty, runs the publish checks, publishes, and opens the section
 * once it has enough articles. Used by the Publish button and by scheduled publishing.
 */
export async function publishArticle(id: string, userId: string, action = "article.publish"): Promise<PublishResult> {
  const a = await prisma.article.findUnique({ where: { id } });
  if (!a) return { ok: false, problems: ["Article not found"] };
  if (!a.authorId || !a.reviewerId) {
    const team = await editorialTeamId();
    const editor = await founderEditorId();
    const author = a.authorId ?? team;
    // Articles the site writes itself are edited by the founder; a guest author's article falls back to its author.
    await prisma.article.update({ where: { id }, data: { authorId: author, reviewerId: a.reviewerId ?? (author === team || author === editor ? editor : author) } });
  }
  const problems = await publishProblems(id);
  if (problems.length) return { ok: false, problems };
  const now = new Date();
  await prisma.article.update({
    where: { id },
    data: {
      status: "PUBLISHED",
      publishedAt: a.publishedAt ?? now,
      lastSubstantiveAt: a.lastSubstantiveAt ?? now,
      reviewBy: reviewByFrom(now, a.hasImmigrationInfo ? 1 : 6),
      scheduledAt: null,
      scheduledById: null,
      scheduleError: null,
    },
  });
  await audit(userId, action, "Article", id);
  await pingIndexNow([`/${pillarInfo(a.pillar).slug}/${a.slug}/`, `/${pillarInfo(a.pillar).slug}/`, "/llms.txt"]);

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
  return { ok: true, note };
}
