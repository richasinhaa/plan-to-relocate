import { prisma } from "@/lib/db";
import { absoluteUrl, pillarInfo, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The newest published guides as RSS. Chrome's "Follow" button, Google Discover and feed readers use it to
 * notice new guides quickly. Each item carries a large image (1200 px wide) for card layouts.
 */
export async function GET() {
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: 50,
    select: {
      title: true,
      slug: true,
      pillar: true,
      metaDescription: true,
      publishedAt: true,
      lastSubstantiveAt: true,
      author: { select: { name: true } },
      featuredImage: { select: { url: true, alt: true } },
    },
  });
  const items = articles
    .map((a) => {
      const url = absoluteUrl(`/${pillarInfo(a.pillar).slug}/${a.slug}/`);
      const img = a.featuredImage ? absoluteUrl(`${a.featuredImage.url}?w=1200`) : null;
      return `    <item>
      <title>${esc(a.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${(a.publishedAt ?? new Date()).toUTCString()}</pubDate>
      <category>${esc(pillarInfo(a.pillar).title)}</category>
      <dc:creator>${esc(a.author?.name ?? `${SITE_NAME} Editorial Team`)}</dc:creator>
      <description>${esc(a.metaDescription ?? "")}</description>${
        img ? `\n      <media:content url="${esc(img)}" medium="image" width="1200" type="image/webp"><media:description>${esc(a.featuredImage!.alt)}</media:description></media:content>` : ""
      }
    </item>`;
    })
    .join("\n");
  const latest = articles[0]?.publishedAt ?? new Date();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(SITE_NAME)}: new guides</title>
    <link>${absoluteUrl("/")}</link>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml"/>
    <description>${esc(SITE_TAGLINE)} Researched guides to moving abroad: visas, costs, housing, money and settling in.</description>
    <language>en-us</language>
    <lastBuildDate>${latest.toUTCString()}</lastBuildDate>
    <image>
      <url>${absoluteUrl("/android-chrome-512x512.png")}</url>
      <title>${esc(SITE_NAME)}: new guides</title>
      <link>${absoluteUrl("/")}</link>
    </image>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900, s-maxage=900" } });
}
