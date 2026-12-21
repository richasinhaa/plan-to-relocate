"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, str } from "@/lib/admin";

export async function toggleRead(fd: FormData) {
  await requireUser(can.publish);
  const id = str(fd, "id");
  await prisma.contactMessage.update({ where: { id }, data: { read: str(fd, "read") === "1" } });
  redirect("/admin/messages/");
}

export async function deleteMessage(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await audit(user.id, "message.delete", "ContactMessage", id);
  redirect("/admin/messages/?ok=Message deleted");
}
