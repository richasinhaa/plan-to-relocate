import { prisma } from "@/lib/db";

/** Author photos by author id (Author.photoId points at a Media row). */
export async function authorPhotos(authors: ({ id: string; photoId: string | null } | null | undefined)[]) {
  const ids = [...new Set(authors.flatMap((a) => (a?.photoId ? [a.photoId] : [])))];
  if (!ids.length) return {} as Record<string, { url: string; alt: string }>;
  const media = await prisma.media.findMany({ where: { id: { in: ids } }, select: { id: true, url: true, alt: true } });
  const byId = new Map(media.map((m) => [m.id, m]));
  return Object.fromEntries(authors.flatMap((a) => (a?.photoId && byId.get(a.photoId) ? [[a.id, { url: byId.get(a.photoId)!.url, alt: byId.get(a.photoId)!.alt }]] : []))) as Record<string, { url: string; alt: string }>;
}
