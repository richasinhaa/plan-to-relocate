import sharp from "sharp";
import { inRenderQueue } from "@/lib/render-queue";
import { prisma } from "@/lib/db";
import { infographicFor } from "@/lib/infographics";
import { renderInfographic } from "@/lib/infographic-image";
import { pillarBySlug } from "@/lib/site";

export const dynamic = "force-dynamic";

const cache = new Map<string, ArrayBuffer>();
// Every guide's image fits (a few hundred KB each), so each is drawn once per server start.
const KEEP = 450;

/** /infographic/<section>/<guide>.jpg (or .png): the guide's infographic as a 1000×1500 image, for published guides. */
export async function GET(_req: Request, { params }: { params: Promise<{ pillar: string; file: string }> }) {
  const { pillar, file } = await params;
  const info = pillarBySlug(pillar);
  const ext = file.match(/\.(jpg|png)$/)?.[1];
  const slug = file.replace(/\.(jpg|png)$/, "");
  if (!info || !ext) return new Response("Not found", { status: 404 });
  const ig = infographicFor(info.pillar, slug);
  if (!ig) return new Response("Not found", { status: 404 });
  const a = await prisma.article.findUnique({ where: { pillar_slug: { pillar: info.pillar, slug } }, select: { status: true } });
  if (!a || a.status !== "PUBLISHED") return new Response("Not found", { status: 404 });

  const key = `${ext}|${info.pillar}/${slug}|${JSON.stringify(ig)}`;
  let body = cache.get(key);
  if (!body) {
    body = await inRenderQueue(async (): Promise<ArrayBuffer> => {
      const hit = cache.get(key);
      if (hit) return hit;
      const png = await (await renderInfographic(ig)).arrayBuffer();
      if (ext === "jpg") {
        const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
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
      "Content-Disposition": `inline; filename="${slug}-infographic.${ext}"`,
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
