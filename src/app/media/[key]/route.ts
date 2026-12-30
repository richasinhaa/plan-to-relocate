import { prisma } from "@/lib/db";
import { storedImage } from "@/lib/image-store";

export const dynamic = "force-dynamic";

// The widths next/image asks for (its default image and device sizes); anything else gets the original file.
const WIDTHS = new Set([16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840]);
// Keys are unique per upload, so the file never changes.
const CACHE = "public, max-age=31536000, immutable";
// 3x4 is the portrait shape Web Stories use for their cover and pages.
const ASPECTS: Record<string, number> = { "16x9": 16 / 9, "4x3": 4 / 3, "1x1": 1, "3x4": 3 / 4 };

export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const q = new URL(req.url).searchParams;
  const w = Number(q.get("w"));
  // Optional crop to a fixed shape (for Google's article images: 16:9, 4:3 and 1:1), centred on the busiest part.
  const ar = ASPECTS[q.get("ar") ?? ""];
  const load = () => prisma.media.findUnique({ where: { key }, select: { data: true, mimeType: true } });
  if (WIDTHS.has(w)) {
    let missing = false;
    const body = await storedImage(`media-${key}-w${w}${ar ? `-ar${ar.toFixed(3)}` : ""}`, async () => {
      const m = await load();
      if (!m?.data || m.mimeType === "image/svg+xml" || m.mimeType === "image/gif") {
        missing = true;
        throw new Error("not resizable");
      }
      const sharp = (await import("sharp")).default;
      let img = sharp(Buffer.from(m.data)).rotate();
      if (ar) {
        // Crop to the shape at the largest size the original allows, then scale down to the asked width.
        const meta = await sharp(Buffer.from(m.data)).rotate().metadata();
        const W = meta.autoOrient?.width ?? meta.width ?? w;
        const H = meta.autoOrient?.height ?? meta.height ?? w;
        const cw = Math.min(W, Math.round(H * ar));
        const ch = Math.round(cw / ar);
        img = img.resize({ width: cw, height: ch, fit: "cover", position: sharp.strategy.attention }).toFormat("png");
        img = sharp(await img.toBuffer());
      }
      const out = await img.resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
    }, { queue: false }).catch(() => null);
    if (body) return new Response(body, { headers: { "Content-Type": "image/webp", "Cache-Control": CACHE } });
    if (!missing) console.error(`could not resize /media/${key} to ${w}px; sending the original`);
  }
  const m = await load();
  if (!m?.data) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m.data), { headers: { "Content-Type": m.mimeType, "Cache-Control": CACHE } });
}
