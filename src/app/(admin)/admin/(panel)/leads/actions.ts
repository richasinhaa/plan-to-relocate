"use server";

import { redirect } from "next/navigation";
import type { LeadStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, str } from "@/lib/admin";

const STATUSES: LeadStatus[] = ["NEW", "CONTACTED", "REFERRED", "CLOSED", "SPAM"];

export async function updateLead(fd: FormData) {
  await requireUser(can.publish);
  const id = str(fd, "id");
  const status = STATUSES.find((s) => s === str(fd, "status")) ?? "NEW";
  const adminNote = str(fd, "adminNote").slice(0, 2000) || null;
  const referredTo = str(fd, "referredTo").slice(0, 300) || null;
  await prisma.lead.update({ where: { id }, data: { status, adminNote, referredTo } });
  redirect(`/admin/leads/?tab=${encodeURIComponent(str(fd, "tab") || "new")}&ok=Lead updated#${id}`);
}

export async function deleteLead(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  await prisma.lead.delete({ where: { id } });
  await audit(user.id, "lead.delete", "Lead", id);
  redirect(`/admin/leads/?tab=${encodeURIComponent(str(fd, "tab") || "new")}&ok=Lead deleted`);
}
