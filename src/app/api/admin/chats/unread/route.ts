import { can, currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Unread Romi conversations and unread messages, polled by the admin inbox bubbles. */
export async function GET() {
  const user = await currentUser();
  if (!user || !can.publish(user.role)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const [count, messages] = await Promise.all([
    prisma.chatConversation.count({ where: { read: false } }),
    prisma.contactMessage.count({ where: { read: false } }),
  ]);
  return Response.json({ count, messages }, { headers: { "Cache-Control": "no-store" } });
}
