import { prisma } from "@/lib/db";
import { absoluteUrl, isIndexable, SITE_NAME } from "@/lib/site";
import { newsPath } from "@/lib/news";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Google News sitemap: only news published in the last 48 hours, as Google asks. Google reads it often,
 * so new stories are found within hours. Older news stays in the main sitemap.
 */
export async function GET() {
  const since = new Date(Date.now() - 48 * 3600 * 1000);
  const items = isIndexable()
    ? await prisma.article.findMany({
        where: { isNews: true, status: "PUBLISHED", noindex: false, publishedAt: { gte: since } },
        orderBy: { publishedAt: "desc" },
        take: 1000,
        select: { title: true, slug: true, pillar: true, publishedAt: true },
      })
    : [];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${items
  .map(
    (a) => `  <url>
    <loc>${esc(absoluteUrl(newsPath(a)))}</loc>
    <news:news>
      <news:publication><news:name>${esc(SITE_NAME)}</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${a.publishedAt!.toISOString()}</news:publication_date>
      <news:title>${esc(a.title)}</news:title>
    </news:news>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
