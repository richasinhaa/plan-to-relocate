import { prisma } from "@/lib/db";
import { validEndpoint } from "@/lib/push-endpoint";

export const dynamic = "force-dynamic";

/** The visitor turned notifications off on our site. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { endpoint?: string } | null;
  if (!validEndpoint(b?.endpoint)) return Response.json({ ok: false }, { status: 400 });
  await prisma.pushSubscriber.updateMany({ where: { endpoint: b.endpoint, active: true }, data: { active: false, unsubscribedAt: new Date() } });
  return Response.json({ ok: true });
}
