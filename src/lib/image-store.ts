import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { inRenderQueue } from "@/lib/render-queue";

const mem = new Map<string, ArrayBuffer>();
const KEEP = 500;

const remember = (id: string, body: ArrayBuffer) => {
  mem.set(id, body);
  if (mem.size > KEEP) mem.delete(mem.keys().next().value!);
};

/**
 * A drawn image by its content key: from memory, else from the database, else drawn (one at a time) and saved.
 * The key must include everything drawn on the image, so a change makes a new image. Database errors never
 * block an image: it is then just drawn.
 */
export async function storedImage(key: string, draw: () => Promise<ArrayBuffer>, { queue = true } = {}): Promise<ArrayBuffer> {
  const id = createHash("sha256").update(key).digest("hex");
  const hit = mem.get(id);
  if (hit) return hit;
  const row = await prisma.renderedImage.findUnique({ where: { id } }).catch(() => null);
  if (row) {
    const b = row.body;
    const body = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    remember(id, body);
    return body;
  }
  // Quick jobs (resizing a photo) skip the queue so they never wait behind a slow drawing.
  const body = queue ? await inRenderQueue(async () => mem.get(id) ?? draw()) : await draw();
  remember(id, body);
  await prisma.renderedImage
    .upsert({ where: { id }, create: { id, body: new Uint8Array(body) }, update: {} })
    .catch((e) => console.error("could not save a drawn image:", (e as Error).message));
  return body;
}

/** PNG bytes as JPEG (what we link to: about a tenth of the size). */
export async function toJpeg(png: ArrayBuffer, quality: number): Promise<ArrayBuffer> {
  const sharp = (await import("sharp")).default;
  const jpg = await sharp(Buffer.from(png)).jpeg({ quality, mozjpeg: true }).toBuffer();
  return jpg.buffer.slice(jpg.byteOffset, jpg.byteOffset + jpg.byteLength) as ArrayBuffer;
}
