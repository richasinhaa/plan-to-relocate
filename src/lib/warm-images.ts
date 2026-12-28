import { prisma } from "@/lib/db";
import { infographicFor } from "@/lib/infographics";
import { pillarInfo } from "@/lib/site";

/**
 * After a start, asks this server for every published guide's pin and infographic image, one by one, so each is
 * drawn (or loaded from the database) before anyone waits for it. Images already saved take milliseconds.
 */
export async function warmImages() {
  const base = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
  const articles = await prisma.article.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, select: { pillar: true, slug: true } });
  const paths = articles.flatMap((a) => {
    const p = pillarInfo(a.pillar).slug;
    return [...(infographicFor(a.pillar, a.slug) ? [`/infographic/${p}/${a.slug}.jpg`] : []), `/pin/${p}/${a.slug}.jpg`];
  });
  let ok = 0;
  for (const path of paths) {
    try {
      const res = await fetch(base + path, { signal: AbortSignal.timeout(120_000) });
      await res.arrayBuffer();
      if (res.ok) ok++;
    } catch {
      // one missing image is not a reason to stop
    }
    // A generous pause: the first warm-up after a design change must not crowd out page requests.
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log(`images ready: ${ok} of ${paths.length}`);
}
