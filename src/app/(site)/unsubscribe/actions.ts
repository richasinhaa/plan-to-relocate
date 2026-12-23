"use server";

import { tokenOk, unsubscribe } from "@/lib/email";

export type UnsubState = { done?: boolean; error?: string };

export async function confirmUnsubscribe(_prev: UnsubState, fd: FormData): Promise<UnsubState> {
  const email = String(fd.get("e") ?? "").toLowerCase();
  const token = String(fd.get("t") ?? "");
  if (!email || !tokenOk(email, token)) return { error: "This unsubscribe link isn't valid. Please use the link in our most recent email." };
  await unsubscribe(email);
  return { done: true };
}
