import { can, currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The admin opened Push notifications: the bell starts counting again from now. */
export async function POST() {
  const user = await currentUser();
  if (!user || !can.seeSubscriberBell(user.role)) return Response.json({ error: "unauthorized" }, { status: 401 });
  await prisma.user.updateMany({ where: { id: user.id }, data: { pushSeenAt: new Date() } });
  return Response.json({ ok: true });
}
