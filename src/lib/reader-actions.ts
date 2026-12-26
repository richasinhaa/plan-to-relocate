"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { clearReaderCookie, currentReader, safeNext, setReaderCookie, tokenHash } from "@/lib/reader";

const TASK_ID = /^[a-z0-9:/_.-]{1,160}$/i;
const cleanIds = (ids: unknown) => (Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string" && TASK_ID.test(x)).slice(0, 400) : []);

/** Second step of signing in: the button on the link's page (a click, so email scanners can't use the link up). */
export async function completeSignIn(fd: FormData) {
  const token = String(fd.get("t") ?? "");
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) redirect("/account/?link=invalid");
  const row = await prisma.readerToken.findUnique({ where: { tokenHash: tokenHash(token) } });
  if (!row || row.usedAt) redirect("/account/?link=used");
  if (row.expiresAt < new Date()) redirect("/account/?link=expired");
  const claimed = await prisma.readerToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (!claimed.count) redirect("/account/?link=used");
  const reader = await prisma.reader.upsert({
    where: { email: row.email },
    create: { email: row.email, name: row.name, updatesConsent: true, done: row.done },
    update: { lastSeenAt: new Date(), ...(row.name ? { name: row.name } : {}) },
  });
  if (row.done.length) await prisma.reader.update({ where: { id: reader.id }, data: { done: [...new Set([...reader.done, ...row.done])] } });
  await setReaderCookie(reader);
  redirect(safeNext(row.next));
}

export async function signOut() {
  await clearReaderCookie();
  redirect("/account/?signed=out");
}

/** Signs out every phone and computer. */
export async function signOutEverywhere() {
  const r = await currentReader();
  if (r) await prisma.reader.update({ where: { id: r.id }, data: { sessionVersion: { increment: 1 } } });
  await clearReaderCookie();
  redirect("/account/?signed=out");
}

/** Deletes the account and everything saved in it (privacy policy). Email requests stay under Leads until their own deletion date. */
export async function deleteAccount() {
  const r = await currentReader();
  if (r) {
    await prisma.readerToken.deleteMany({ where: { email: r.email } });
    await prisma.reader.delete({ where: { id: r.id } });
  }
  await clearReaderCookie();
  redirect("/account/?signed=deleted");
}

/**
 * Called by the plan page: saves the plan to the account and merges the ticks made on this device with the saved
 * ones. Returns the merged ticks, or signedIn false for visitors without an account.
 */
export async function syncPlan(plan: string, localDone: string[]): Promise<{ signedIn: boolean; name?: string | null; done?: string[] }> {
  const r = await currentReader();
  if (!r) return { signedIn: false };
  const q = String(plan).slice(0, 500);
  const done = [...new Set([...r.done, ...cleanIds(localDone)])];
  await prisma.reader.update({ where: { id: r.id }, data: { plan: /^to=/.test(q) ? q : r.plan, done, lastSeenAt: new Date() } });
  return { signedIn: true, name: r.name, done };
}

export async function saveTick(id: string, on: boolean) {
  const r = await currentReader();
  if (!r || !TASK_ID.test(id)) return;
  const done = new Set(r.done);
  if (on) done.add(id);
  else done.delete(id);
  await prisma.reader.update({ where: { id: r.id }, data: { done: [...done].slice(0, 400) } });
}

export async function forgetPlan() {
  const r = await currentReader();
  if (r) await prisma.reader.update({ where: { id: r.id }, data: { plan: null, done: [] } });
  revalidatePath("/account/");
}
