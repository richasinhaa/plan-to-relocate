import { can, currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Unread Romi conversations, polled by the admin inbox bubble. */
export async function GET() {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const count = await prisma.chatConversation.count({ where: { read: false } });
  return Response.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
