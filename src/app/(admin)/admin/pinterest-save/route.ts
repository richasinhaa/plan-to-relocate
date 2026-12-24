import { prisma } from "@/lib/db";
import { can, currentUser } from "@/lib/auth";
import { pinPath, pinterestSaveUrl } from "@/lib/pin-links";
import { absoluteUrl, pillarInfo } from "@/lib/site";

export const dynamic = "force-dynamic";

/** The admin's "Save" link (before Pinterest is connected): counts it, then opens Pinterest's save page. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return new Response("Not allowed", { status: 403 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const a = await prisma.article.findUnique({ where: { id }, select: { id: true, slug: true, pillar: true, title: true, metaDescription: true } });
  if (!a) return new Response("Not found", { status: 404 });
  const p = pillarInfo(a.pillar);
  await prisma.pinterestPin.create({ data: { articleId: a.id, via: "link", board: p.title } });
  return Response.redirect(pinterestSaveUrl(absoluteUrl(`/${p.slug}/${a.slug}/`), absoluteUrl(pinPath(p.slug, a.slug)), a.metaDescription ?? a.title), 302);
}
