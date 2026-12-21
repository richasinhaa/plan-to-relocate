"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, str } from "@/lib/admin";

const back = (fd: FormData, msg: string) => {
  const tab = ["PENDING", "APPROVED", "SPAM"].includes(str(fd, "tab")) ? str(fd, "tab") : "PENDING";
  redirect(`/admin/comments/?tab=${tab}&ok=${encodeURIComponent(msg)}`);
};

export async function moderateComment(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const to = str(fd, "to");
  if (to === "DELETE") {
    await prisma.comment.delete({ where: { id } });
    await audit(user.id, "comment.delete", "Comment", id);
    return back(fd, "Comment deleted");
  }
  if (to !== "APPROVED" && to !== "SPAM" && to !== "PENDING") return back(fd, "Nothing changed");
  await prisma.comment.update({ where: { id }, data: { status: to, approvedAt: to === "APPROVED" ? new Date() : null } });
  await audit(user.id, `comment.${to.toLowerCase()}`, "Comment", id);
  back(fd, to === "APPROVED" ? "Comment approved and now visible" : to === "SPAM" ? "Marked as spam" : "Moved back to pending");
}

export async function replyToComment(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const reply = String(fd.get("reply") ?? "").replace(/\r\n/g, "\n").trim().slice(0, 3000) || null;
  await prisma.comment.update({
    where: { id },
    data: { reply, repliedAt: reply ? new Date() : null, ...(reply ? { status: "APPROVED", approvedAt: new Date() } : {}) },
  });
  await audit(user.id, "comment.reply", "Comment", id);
  back(fd, reply ? "Reply saved and comment approved" : "Reply removed");
}
