import { storedImage, toJpeg } from "@/lib/image-store";
import { prisma } from "@/lib/db";
import { infographicFor } from "@/lib/infographics";
import { renderInfographic } from "@/lib/infographic-image";
import { pillarBySlug } from "@/lib/site";

export const dynamic = "force-dynamic";

const DESIGN = "infographic-2";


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

  // DESIGN: change it when the drawing changes, so saved images are drawn again.
  const key = `${DESIGN}|${ext}|${info.pillar}/${slug}|${JSON.stringify(ig)}`;
  const body = await storedImage(key, async () => {
    const png = await (await renderInfographic(ig)).arrayBuffer();
    return ext === "jpg" ? toJpeg(png, 88) : png;
  });
  return new Response(body, {
    headers: {
      "Content-Type": ext === "jpg" ? "image/jpeg" : "image/png",
      "Content-Disposition": `inline; filename="${slug}-infographic.${ext}"`,
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
