import sharp from "sharp";
import { inRenderQueue } from "@/lib/render-queue";
import { prisma } from "@/lib/db";
import { guideCountry } from "@/lib/guide-country";
import { renderPin } from "@/lib/pin";
import { pillarBySlug } from "@/lib/site";

export const dynamic = "force-dynamic";

// Recently made pins, so a page full of previews doesn't redraw the same image. A new title or photo makes a new key.
const cache = new Map<string, ArrayBuffer>();
// Every guide's image fits (a few hundred KB each), so each is drawn once per server start.
const KEEP = 450;

/** /pin/<section>/<guide>.jpg (or .png): a 1000×1500 Pinterest image for a published guide. */
export async function GET(_req: Request, { params }: { params: Promise<{ pillar: string; file: string }> }) {
  const { pillar, file } = await params;
  const info = pillarBySlug(pillar);
  // .jpg is what we link to (about a tenth of the size, so Pinterest fetches it quickly); .png still works for pins saved earlier.
  const ext = file.match(/\.(jpg|png)$/)?.[1];
  const slug = file.replace(/\.(jpg|png)$/, "");
  if (!info || !ext) return new Response("Not found", { status: 404 });
  const a = await prisma.article.findUnique({
    where: { pillar_slug: { pillar: info.pillar, slug } },
    select: { title: true, status: true, featuredImageId: true },
  });
  if (!a || a.status !== "PUBLISHED") return new Response("Not found", { status: 404 });
  // A guide about one country says so on the pin; a guide covering several doesn't name any.
  // Same rule as the label on the guide's photo: its country journey, else the place in its address.
  const country = guideCountry(`${pillar}/${slug}`);
  const key = `${ext}|${info.pillar}/${slug}|${a.title}|${a.featuredImageId ?? ""}|${country ?? ""}`;
  let body = cache.get(key);
  if (!body) {
    body = await inRenderQueue(async (): Promise<ArrayBuffer> => {
      const hit = cache.get(key);
      if (hit) return hit;
      const png = await (await renderPin({ title: a.title, category: info.title, country, imageId: a.featuredImageId })).arrayBuffer();
      if (ext === "jpg") {
        const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
        body = jpg.buffer.slice(jpg.byteOffset, jpg.byteOffset + jpg.byteLength) as ArrayBuffer;
      } else body = png;
      return body!;
    });
    cache.set(key, body);
    if (cache.size > KEEP) cache.delete(cache.keys().next().value!);
  }
  return new Response(body, {
    headers: {
      "Content-Type": ext === "jpg" ? "image/jpeg" : "image/png",
      // A day in browsers, a week at Cloudflare: a new title or image shows within a day.
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
