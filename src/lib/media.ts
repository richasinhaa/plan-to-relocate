import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_WIDTH = 2000;

// Keep memory low on a small Railway container: no libvips cache, one thread per image.
sharp.cache(false);
sharp.concurrency(1);

/** Resize to at most 2000px wide and convert to WebP. Rejects anything that isn't a real image. */
export async function processImage(input: Buffer): Promise<{ data: Buffer; width: number; height: number }> {
  const img = sharp(input, { failOn: "error" }).rotate(); // honour EXIF orientation, then strip metadata
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error("Not an image");
  const out = await img
    .resize({ width: Math.min(meta.width, MAX_WIDTH), withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  return { data: out.data, width: out.info.width, height: out.info.height };
}

export function mediaUrl(key: string): string {
  return `/media/${key}`;
}

/** Pre-filled on every upload; the owner adds her own photos. */
export const DEFAULT_CREDIT = "PlanToRelocate";
export const DEFAULT_LICENCE = "Own photo";
