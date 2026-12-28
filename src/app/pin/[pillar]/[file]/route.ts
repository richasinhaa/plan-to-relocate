import { storedImage, toJpeg } from "@/lib/image-store";
import { prisma } from "@/lib/db";
import { guideCountry } from "@/lib/guide-country";
import { renderPin } from "@/lib/pin";
import { pillarBySlug } from "@/lib/site";

export const dynamic = "force-dynamic";

const DESIGN = "pin-1";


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
  // DESIGN: change it when the drawing changes, so saved images are drawn again.
  const key = `${DESIGN}|${ext}|${info.pillar}/${slug}|${a.title}|${a.featuredImageId ?? ""}|${country ?? ""}`;
  const body = await storedImage(key, async () => {
    const png = await (await renderPin({ title: a.title, category: info.title, country, imageId: a.featuredImageId })).arrayBuffer();
    return ext === "jpg" ? toJpeg(png, 86) : png;
  });
  return new Response(body, {
    headers: {
      "Content-Type": ext === "jpg" ? "image/jpeg" : "image/png",
      // A day in browsers, a week at Cloudflare: a new title or image shows within a day.
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
