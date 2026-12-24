import { prisma } from "@/lib/db";
import { CLUSTERS } from "@/lib/clusters";
import { renderPin } from "@/lib/pin";
import { pillarBySlug } from "@/lib/site";

export const dynamic = "force-dynamic";

// Recently made pins, so a page full of previews doesn't redraw the same image. A new title or photo makes a new key.
const cache = new Map<string, ArrayBuffer>();
const KEEP = 60;

/** /pin/<section>/<guide>.png: a 1000×1500 Pinterest image for a published guide. */
export async function GET(_req: Request, { params }: { params: Promise<{ pillar: string; file: string }> }) {
  const { pillar, file } = await params;
  const info = pillarBySlug(pillar);
  const slug = file.replace(/\.png$/, "");
  if (!info || !file.endsWith(".png")) return new Response("Not found", { status: 404 });
  const a = await prisma.article.findUnique({
    where: { pillar_slug: { pillar: info.pillar, slug } },
    select: { title: true, status: true, featuredImageId: true, countries: { select: { name: true } }, cities: { select: { country: { select: { name: true } } } } },
  });
  if (!a || a.status !== "PUBLISHED") return new Response("Not found", { status: 404 });
  // A guide about one country says so on the pin; a guide covering several doesn't name any.
  // Linked countries first; otherwise the country journey the guide belongs to, when that journey is one country.
  let names = [...new Set([...a.countries.map((c) => c.name), ...a.cities.map((c) => c.country.name)])];
  if (!names.length) {
    const ref = `${pillar}/${slug}`;
    const homes = CLUSTERS.filter((c) => c.kind === "destination" && c.stages.some((st) => st.articles.includes(ref)));
    const slugs = [...new Set(homes.flatMap((c) => c.countries ?? []))];
    if (slugs.length === 1) names = (await prisma.country.findMany({ where: { slug: slugs[0] }, select: { name: true } })).map((c) => c.name);
  }
  const country = names.length === 1 ? names[0] : null;
  const key = `${info.pillar}/${slug}|${a.title}|${a.featuredImageId ?? ""}|${country ?? ""}`;
  let body = cache.get(key);
  if (!body) {
    body = await (await renderPin({ title: a.title, category: info.title, country, imageId: a.featuredImageId })).arrayBuffer();
    cache.set(key, body);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value!);
  }
  return new Response(body, {
    headers: {
      "Content-Type": "image/png",
      // A day in browsers, a week at Cloudflare: a new title or image shows within a day.
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
