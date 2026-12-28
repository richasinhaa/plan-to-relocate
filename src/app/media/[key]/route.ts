import { prisma } from "@/lib/db";
import { storedImage } from "@/lib/image-store";

export const dynamic = "force-dynamic";

// The widths next/image asks for (its default image and device sizes); anything else gets the original file.
const WIDTHS = new Set([16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840]);
// Keys are unique per upload, so the file never changes.
const CACHE = "public, max-age=31536000, immutable";

export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const w = Number(new URL(req.url).searchParams.get("w"));
  const load = () => prisma.media.findUnique({ where: { key }, select: { data: true, mimeType: true } });
  if (WIDTHS.has(w)) {
    let missing = false;
    const body = await storedImage(`media-${key}-w${w}`, async () => {
      const m = await load();
      if (!m?.data || m.mimeType === "image/svg+xml" || m.mimeType === "image/gif") {
        missing = true;
        throw new Error("not resizable");
      }
      const sharp = (await import("sharp")).default;
      const out = await sharp(Buffer.from(m.data)).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
      return out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
    }, { queue: false }).catch(() => null);
    if (body) return new Response(body, { headers: { "Content-Type": "image/webp", "Cache-Control": CACHE } });
    if (!missing) console.error(`could not resize /media/${key} to ${w}px; sending the original`);
  }
  const m = await load();
  if (!m?.data) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m.data), { headers: { "Content-Type": m.mimeType, "Cache-Control": CACHE } });
}
