"use server";

import { prisma } from "@/lib/db";
import { ipHash } from "@/lib/visitor";
import { CAPTCHA_FAILED, captchaOk } from "@/lib/captcha";
import { HOUSEHOLDS, LEAD_SERVICES, MOVE_WINDOWS } from "@/lib/lead-options";

export type LeadState = { ok?: boolean; error?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);
const pick = <T extends readonly string[]>(list: T, v: string) => ((list as readonly string[]).includes(v) ? v : null);

/** Shared spam checks: honeypot, minimum time on page, captcha, rate limit per hashed IP. */
async function screen(fd: FormData, minMs: number): Promise<{ ip: string | null; error?: string; silent?: boolean }> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  if (get("website")) return { ip: null, silent: true };
  const started = Number(get("t"));
  if (!started || Date.now() - started < minMs) return { ip: null, error: "Please take a moment and try again." };
  if (!(await captchaOk(fd))) return { ip: null, error: CAPTCHA_FAILED };
  const ip = await ipHash();
  if (ip) {
    const recent = await prisma.lead.count({ where: { ipHash: ip, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
    if (recent >= 5) return { ip, error: "We've had several requests from your connection. Please try again later." };
  }
  return { ip };
}

function sourcePath(fd: FormData) {
  const p = String(fd.get("source") ?? "").trim();
  return p.startsWith("/") ? p.slice(0, 300) : null;
}

export async function submitMoveHelp(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 4000);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };

  const name = clean(get("name"), 80);
  const email = clean(get("email"), 200).toLowerCase();
  const phone = clean(get("phone"), 40) || null;
  const fromCountry = clean(get("from"), 60) || null;
  const toCountry = clean(get("to"), 60) || null;
  const toCity = clean(get("city"), 60) || null;
  const moveWindow = pick(MOVE_WINDOWS, get("when"));
  const household = pick(HOUSEHOLDS, get("household"));
  const services = fd.getAll("services").map(String).filter((k) => LEAD_SERVICES.some((x) => x.key === k));
  const notes = get("notes").replace(/\r\n/g, "\n").slice(0, 1500) || null;

  if (!name) return { error: "Please add your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address so we can reply." };
  if (!toCountry) return { error: "Please choose where you are moving to." };
  if (phone && !/^[+()\d\s.-]{6,40}$/.test(phone)) return { error: "Please check the phone number, or leave it blank." };
  if (/https?:\/\/|www\./i.test(`${name} ${notes ?? ""}`)) return { error: "Please leave out links." };

  const dup = await prisma.lead.findFirst({
    where: { kind: "MOVE_HELP", email, toCountry, createdAt: { gte: new Date(Date.now() - 86400_000) } },
    select: { id: true },
  });
  if (dup) return { ok: true };

  await prisma.lead.create({
    data: {
      kind: "MOVE_HELP",
      name, email, phone, fromCountry, toCountry, toCity, moveWindow, household, services, notes,
      shareConsent: get("share") === "1",
      updatesConsent: get("updates") === "1",
      sourcePath: sourcePath(fd),
      ipHash: s.ip,
    },
  });
  return { ok: true };
}

export async function subscribeUpdates(_prev: LeadState, fd: FormData): Promise<LeadState> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const s = await screen(fd, 2000);
  if (s.silent) return { ok: true };
  if (s.error) return { error: s.error };
  const email = clean(get("email"), 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const toCountry = clean(get("to"), 60) || null;

  const existing = await prisma.lead.findFirst({ where: { email, updatesConsent: true }, select: { id: true } });
  if (existing) return { ok: true };
  await prisma.lead.create({
    data: { kind: "UPDATES", email, toCountry, updatesConsent: true, sourcePath: sourcePath(fd), ipHash: s.ip },
  });
  return { ok: true };
}
