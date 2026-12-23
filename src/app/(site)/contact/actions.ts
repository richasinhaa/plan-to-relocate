"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { CAPTCHA_FAILED, captchaOk } from "@/lib/captcha";
import { notifyTeam } from "@/lib/enquiry";

const TOPICS = ["General", "Correction", "Privacy request", "Editorial", "Advertising", "Listing request"] as const;

export type ContactState = { ok?: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendContactMessage(_prev: ContactState, fd: FormData): Promise<ContactState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  // Spam traps: a hidden field people never fill, and a minimum time on the page.
  if (get("website")) return { ok: true };
  const started = Number(get("t"));
  if (!started || Date.now() - started < 3000) return { error: "Please take a moment and try again." };

  const name = get("name").slice(0, 120);
  const email = get("email").slice(0, 200);
  const topic = (TOPICS as readonly string[]).includes(get("topic")) ? get("topic") : "General";
  const pageUrl = get("pageUrl").slice(0, 500) || null;
  const message = get("message").slice(0, 5000);
  if (!name) return { error: "Please add your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address so we can reply." };
  if (message.length < 10) return { error: "Please write a little more so we can help." };
  if (!(await captchaOk(fd))) return { error: CAPTCHA_FAILED };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "";
  const ipHash = ip ? createHash("sha256").update(`${ip}|${process.env.AUTH_SECRET ?? ""}`).digest("hex").slice(0, 32) : null;
  if (ipHash) {
    const recent = await prisma.contactMessage.count({ where: { ipHash, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
    if (recent >= 5) return { error: "Too many messages from your connection. Please try again later." };
  }

  await prisma.contactMessage.create({ data: { name, email, topic, pageUrl, message, ipHash } });
  await notifyTeam({ name, email, topic, message, from: pageUrl ?? "the contact page" });
  return { ok: true };
}
