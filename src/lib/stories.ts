import { prisma } from "@/lib/db";
import { absoluteUrl, pillarBySlug, pillarInfo, SITE_NAME } from "@/lib/site";

/**
 * Web Stories: each published guide with a photo and key takeaways becomes a short tap-through story
 * (cover, one page per takeaway, then a page that opens the full guide). Google shows these in Discover
 * and in search, often for newer sites before their articles appear there.
 */

const MIN_TAKEAWAYS = 3;
const MAX_TAKEAWAYS = 6;

/** "- point" lines from the guide's Key takeaways, as plain text (links and bold removed). */
export function takeaways(summary: string | null | undefined): string[] {
  if (!summary) return [];
  return summary
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^[-*] /.test(l))
    .map((l) =>
      l
        .replace(/^[-*] /, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\*\*|__|`/g, "")
        .trim(),
    )
    .filter(Boolean)
    .slice(0, MAX_TAKEAWAYS);
}

const storySelect = {
  id: true,
  title: true,
  slug: true,
  pillar: true,
  summary: true,
  metaDescription: true,
  publishedAt: true,
  lastSubstantiveAt: true,
  updatedAt: true,
  featuredImage: { select: { url: true, alt: true } },
} as const;

/** Every guide that has what a story needs: published, indexable, a photo and at least three takeaways. */
export async function storyGuides() {
  const rows = await prisma.article.findMany({
    where: { status: "PUBLISHED", noindex: false, featuredImageId: { not: null }, summary: { not: null } },
    orderBy: { publishedAt: "desc" },
    select: storySelect,
  });
  return rows.filter((a) => takeaways(a.summary).length >= MIN_TAKEAWAYS);
}

export async function storyGuide(pillarSlug: string, slug: string) {
  const info = pillarBySlug(pillarSlug);
  if (!info) return null;
  const a = await prisma.article.findFirst({
    where: { pillar: info.pillar, slug, status: "PUBLISHED", noindex: false, featuredImageId: { not: null } },
    select: storySelect,
  });
  if (!a || takeaways(a.summary).length < MIN_TAKEAWAYS) return null;
  return a;
}

export const storyPath = (a: { pillar: Parameters<typeof pillarInfo>[0]; slug: string }) => `/stories/${pillarInfo(a.pillar).slug}/${a.slug}/`;
export const guidePath = (a: { pillar: Parameters<typeof pillarInfo>[0]; slug: string }) => `/${pillarInfo(a.pillar).slug}/${a.slug}/`;

/** The guide's photo in portrait (3:4), the shape stories use. */
export const storyImage = (url: string, w: 640 | 1080 = 1080) => absoluteUrl(`${url}?w=${w}&ar=3x4`);

export const STORY_PUBLISHER = SITE_NAME;
