import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const FIELD = { show: "delivered", click: "clicked", close: "closed" } as const;

/** Delivery, click and close reports from the service worker. The campaign token stops made-up reports. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { c?: string; k?: string; t?: string } | null;
  const field = b?.t && b.t in FIELD ? FIELD[b.t as keyof typeof FIELD] : null;
  if (!field || typeof b?.c !== "string" || typeof b?.k !== "string" || b.c.length > 40) return new Response(null, { status: 204 });
  await prisma.pushCampaign.updateMany({ where: { id: b.c, token: b.k }, data: { [field]: { increment: 1 } } }).catch(() => {});
  return new Response(null, { status: 204 });
}
