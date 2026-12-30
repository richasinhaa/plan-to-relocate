import { can, currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { newSubscriberCount } from "@/lib/push-admin";

export const dynamic = "force-dynamic";

/** Unread Romi conversations, unread messages and (for admins) new push subscribers, polled by the admin inbox bubbles. */
export async function GET() {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const [count, messages, subscribers] = await Promise.all([
    prisma.chatConversation.count({ where: { read: false } }),
    prisma.contactMessage.count({ where: { read: false } }),
    can.seeSubscriberBell(user.role) ? newSubscriberCount(user.id) : 0,
  ]);
  return Response.json({ count, messages, subscribers }, { headers: { "Cache-Control": "no-store" } });
}
