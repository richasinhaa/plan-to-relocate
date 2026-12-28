import { prisma } from "@/lib/db";
import { can, currentUser } from "@/lib/auth";
import { pinPath, pinterestSaveUrl } from "@/lib/pin-links";
import { infographicFor, infographicPath } from "@/lib/infographics";
import { absoluteUrl, pillarInfo } from "@/lib/site";

export const dynamic = "force-dynamic";

/** The admin's "Save" link (before Pinterest is connected): counts it, then opens Pinterest's save page. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return new Response("Not allowed", { status: 403 });
  const q = new URL(req.url).searchParams;
  const id = q.get("id") ?? "";
  const kind = q.get("kind") === "infographic" ? "infographic" : "guide";
  const a = await prisma.article.findUnique({ where: { id }, select: { id: true, slug: true, pillar: true, title: true, metaDescription: true } });
  if (!a) return new Response("Not found", { status: 404 });
  const p = pillarInfo(a.pillar);
  const ig = kind === "infographic" ? infographicFor(a.pillar, a.slug) : null;
  if (kind === "infographic" && !ig) return new Response("This guide has no infographic", { status: 404 });
  await prisma.pinterestPin.create({ data: { articleId: a.id, via: "link", board: p.title, kind } });
  const image = absoluteUrl(ig ? infographicPath(p.slug, a.slug) : pinPath(p.slug, a.slug));
  const description = ig ? `${ig.title}: ${a.metaDescription ?? a.title}` : (a.metaDescription ?? a.title);
  return Response.redirect(pinterestSaveUrl(absoluteUrl(`/${p.slug}/${a.slug}/`), image, description), 302);
}
