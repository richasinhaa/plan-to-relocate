import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const m = await prisma.media.findUnique({ where: { key }, select: { data: true, mimeType: true } });
  if (!m?.data) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(m.data), {
    headers: {
      "Content-Type": m.mimeType,
      // Keys are unique per upload, so the file never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
