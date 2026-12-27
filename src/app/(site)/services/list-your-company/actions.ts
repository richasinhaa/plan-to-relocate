"use server";

import { prisma } from "@/lib/db";
import { ipHash } from "@/lib/visitor";
import { CAPTCHA_FAILED, captchaOk } from "@/lib/captcha";
import { notifyTeam } from "@/lib/enquiry";
import { SERVICE_CATEGORIES, SERVICE_COUNTRIES } from "@/lib/services";

export type ApplyState = { ok?: boolean; error?: string };

const clean = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A company asking to be listed. Stored for the owner to check; nothing is published automatically. */
export async function applyToList(_prev: ApplyState, fd: FormData): Promise<ApplyState> {
  if (clean(fd.get("website_url_confirm"), 10)) return { ok: true }; // honeypot
  const started = Number(fd.get("t"));
  if (!started || Date.now() - started < 4000) return { error: "Please take a moment and try again." };
  if (!(await captchaOk(fd))) return { error: CAPTCHA_FAILED };

  const company = clean(fd.get("company"), 120);
  const contactName = clean(fd.get("contactName"), 80);
  const email = clean(fd.get("email"), 200).toLowerCase();
  let website = clean(fd.get("site"), 300);
  if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
  const category = SERVICE_CATEGORIES.find((c) => c.key === fd.get("category"))?.key;
  const countries = fd.getAll("countries").map(String).filter((c) => c === "other" || SERVICE_COUNTRIES.some((s) => s.slug === c)).slice(0, 12);

  if (company.length < 2) return { error: "Please add your company's name." };
  try {
    const u = new URL(website);
    if (!u.hostname.includes(".")) throw new Error();
  } catch {
    return { error: "Please add your company's website." };
  }
  if (!category) return { error: "Please choose what your company does." };
  if (!countries.length) return { error: "Please choose at least one country you serve." };
  if (contactName.length < 2) return { error: "Please add your name." };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };

  const ip = await ipHash();
  if (ip && (await prisma.partnerApplication.count({ where: { ipHash: ip, createdAt: { gte: new Date(Date.now() - 86_400_000) } } })) >= 3) {
    return { error: "We've already had several applications from your connection today. We'll be in touch." };
  }
  const registration = clean(fd.get("registration"), 300) || null;
  const message = String(fd.get("message") ?? "").trim().slice(0, 2000) || null;
  const phone = clean(fd.get("phone"), 40) || null;
  await prisma.partnerApplication.create({ data: { company, website, category, countries, contactName, email, phone, registration, message, ipHash: ip } });
  await notifyTeam({
    name: contactName,
    email,
    topic: "Listing application",
    message: [`${company} (${website})`, `Category: ${SERVICE_CATEGORIES.find((c) => c.key === category)!.label}`, `Countries: ${countries.join(", ")}`, registration && `Registration: ${registration}`, message].filter(Boolean).join("\n"),
    from: "/services/list-your-company/",
  }).catch(() => false);
  return { ok: true };
}
