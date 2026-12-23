"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, str } from "@/lib/admin";

export async function setChatRead(fd: FormData) {
  await requireUser(can.publish);
  const id = str(fd, "id");
  const read = str(fd, "read") === "1";
  await prisma.chatConversation.update({ where: { id }, data: { read } });
  redirect(read ? `/admin/chats/${id}/` : "/admin/chats/?ok=Marked unread");
}

export async function markAllChatsRead() {
  await requireUser(can.publish);
  const { count } = await prisma.chatConversation.updateMany({ where: { read: false }, data: { read: true } });
  redirect(`/admin/chats/?ok=${count} chat${count === 1 ? "" : "s"} marked read`);
}

export async function deleteChat(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  await prisma.chatConversation.delete({ where: { id } });
  await audit(user.id, "chat.delete", "ChatConversation", id);
  redirect("/admin/chats/?ok=Chat deleted");
}

/** Privacy policy housekeeping: chats older than 12 months. */
export async function deleteOldChats() {
  const user = await requireUser(can.publish);
  const before = new Date(Date.now() - 365 * 86400_000);
  const { count } = await prisma.chatConversation.deleteMany({ where: { lastMessageAt: { lt: before } } });
  await audit(user.id, "chat.purge", "ChatConversation", `before ${before.toISOString().slice(0, 10)}`, { count });
  redirect(`/admin/chats/?ok=${count} old chat${count === 1 ? "" : "s"} deleted`);
}
