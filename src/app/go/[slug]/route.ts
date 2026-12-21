import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|bingpreview|headless/i;

/** Outbound link to a listed provider: counts the click, then sends the reader to the provider (affiliate URL if set). */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await prisma.serviceProvider.findFirst({ where: { slug, published: true }, select: { id: true, website: true, affiliateUrl: true } });
  const headers = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer-when-downgrade" };
  if (!p) return Response.redirect(absoluteUrl("/services/"), 302);
  const target = p.affiliateUrl || p.website;
  if (!/^https?:\/\//i.test(target)) return Response.redirect(absoluteUrl("/services/"), 302);
  if (!BOT.test(req.headers.get("user-agent") ?? "")) {
    await prisma.serviceProvider.update({ where: { id: p.id }, data: { clicks: { increment: 1 } } }).catch(() => null);
  }
  return new Response(null, { status: 302, headers: { ...headers, Location: target } });
}
