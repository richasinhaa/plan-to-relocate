import { prisma } from "@/lib/db";
import { guideCountry } from "@/lib/guide-country";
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
    select: { title: true, status: true, featuredImageId: true },
  });
  if (!a || a.status !== "PUBLISHED") return new Response("Not found", { status: 404 });
  // A guide about one country says so on the pin; a guide covering several doesn't name any.
  // Same rule as the label on the guide's photo: its country journey, else the place in its address.
  const country = guideCountry(`${pillar}/${slug}`);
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
