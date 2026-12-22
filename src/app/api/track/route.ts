import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|monitor|facebookexternalhit|embedly|whatsapp|curl|wget|python|httpclient|axios|node-fetch/i;
const FIELD = { v: "views", r: "reads", s: "shares" } as const;

/**
 * Counts guide views, reads to the end and share clicks as daily totals. Nothing about the visitor is stored: no
 * cookie is set, no IP address or identifier is kept. Bots and signed-in team members are not counted.
 */
export async function POST(req: Request) {
  const ok = new Response(null, { status: 204 });
  try {
    if (BOT.test(req.headers.get("user-agent") ?? "")) return ok;
    const jar = await cookies();
    if (jar.getAll().some((c) => c.name.endsWith("authjs.session-token"))) return ok;
    const { a, e } = JSON.parse(await req.text()) as { a?: unknown; e?: unknown };
    if (typeof a !== "string" || a.length > 40 || typeof e !== "string" || !(e in FIELD)) return ok;
    const field = FIELD[e as keyof typeof FIELD];
    const article = await prisma.article.findUnique({ where: { id: a }, select: { status: true } });
    if (article?.status !== "PUBLISHED") return ok;
    const day = new Date(new Date().toISOString().slice(0, 10));
    await prisma.articleDailyStat.upsert({
      where: { articleId_day: { articleId: a, day } },
      create: { articleId: a, day, [field]: 1 },
      update: { [field]: { increment: 1 } },
    });
  } catch {
    // never let counting break anything
  }
  return ok;
}
