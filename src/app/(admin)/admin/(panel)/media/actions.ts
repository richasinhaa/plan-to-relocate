"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit, optStr, str } from "@/lib/admin";
import { slugify } from "@/lib/markdown";
import { MAX_UPLOAD_BYTES, mediaUrl, processImage } from "@/lib/media";

const back = (q: string) => redirect(`/admin/media/?${q}`);

export async function uploadMedia(fd: FormData) {
  const user = await requireUser();
  const file = fd.get("file");
  const alt = str(fd, "alt");
  const returnTo = optStr(fd, "returnTo");
  if (!(file instanceof File) || file.size === 0) back("error=Choose an image to upload");
  const f = file as File;
  if (f.size > MAX_UPLOAD_BYTES) back("error=Image is larger than 15 MB");
  if (!alt) back("error=Alt text is required (describe the image for people who can't see it)");
  let processed;
  try {
    processed = await processImage(Buffer.from(await f.arrayBuffer()));
  } catch {
    back("error=That file isn't a supported image (use JPG, PNG, WebP or AVIF)");
  }
  const { data, width, height } = processed!;
  const base = slugify(f.name.replace(/\.[a-z0-9]+$/i, "")).slice(0, 50) || "image";
  const key = `${base}-${randomBytes(4).toString("hex")}.webp`;
  const m = await prisma.media.create({
    data: {
      key, url: mediaUrl(key), width, height, alt, data: new Uint8Array(data), mimeType: "image/webp", size: data.length,
      credit: optStr(fd, "credit"), licence: optStr(fd, "licence"), sourceUrl: optStr(fd, "sourceUrl"),
    },
  });
  await audit(user.id, "media.upload", "Media", m.id);
  if (returnTo?.startsWith("/admin/articles/")) {
    await prisma.article.update({ where: { id: returnTo.split("/")[3] }, data: { featuredImageId: m.id } });
    redirect(`${returnTo}?ok=Image uploaded and set as featured image`);
  }
  back("ok=Image uploaded");
}

export async function updateMedia(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (!str(fd, "alt")) back("error=Alt text can't be empty");
  await prisma.media.update({ where: { id }, data: { alt: str(fd, "alt"), credit: optStr(fd, "credit"), licence: optStr(fd, "licence"), sourceUrl: optStr(fd, "sourceUrl") } });
  await audit(user.id, "media.update", "Media", id);
  back("ok=Saved");
}

export async function deleteMedia(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const used = await prisma.article.count({ where: { featuredImageId: id } });
  if (used) back(`error=This image is the featured image on ${used} article(s); change those first`);
  await prisma.media.delete({ where: { id } });
  await audit(user.id, "media.delete", "Media", id);
  back("ok=Deleted");
}
