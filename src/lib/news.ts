import { prisma } from "@/lib/db";
import { guideCountry } from "@/lib/guide-country";
import { pillarInfo } from "@/lib/site";

/**
 * News: short, dated stories about official announcements (visa rules, fees, tax and cost-of-living changes).
 * They are ordinary articles flagged isNews, so they share the editor, scheduling, photos, sources and pushes.
 */

const newsSelect = {
  id: true,
  title: true,
  slug: true,
  pillar: true,
  metaDescription: true,
  publishedAt: true,
  updatedAt: true,
  featuredImage: { select: { url: true, alt: true } },
} as const;

export const newsPath = (a: { pillar: Parameters<typeof pillarInfo>[0]; slug: string }) => `/${pillarInfo(a.pillar).slug}/${a.slug}/`;

/** The one country a story is about ("Singapore"), or null when it covers several. */
export const newsCountry = (a: { pillar: Parameters<typeof pillarInfo>[0]; slug: string }) => guideCountry(newsPath(a));

export function latestNews(take = 30, skip = 0) {
  return prisma.article.findMany({
    where: { isNews: true, status: "PUBLISHED", noindex: false },
    orderBy: { publishedAt: "desc" },
    take,
    skip,
    select: newsSelect,
  });
}

export const newsCount = () => prisma.article.count({ where: { isNews: true, status: "PUBLISHED", noindex: false } });

/** "2 hours ago", "Yesterday", or a date: news readers care how fresh it is. */
export function freshness(d: Date, now = new Date()): string {
  const mins = Math.max(0, Math.round((now.getTime() - d.getTime()) / 60000));
  if (mins < 60) return mins <= 1 ? "Just now" : `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}
