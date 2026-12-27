"use server";

import { redirect } from "next/navigation";
import type { ServiceCategory } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, bool, date, optStr, str } from "@/lib/admin";
import { SERVICE_CATEGORIES, SERVICE_COUNTRIES } from "@/lib/services";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isRedirect = (e: unknown) => (e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT");
const httpsUrl = (v: string | null) => {
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};

export async function saveProvider(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = optStr(fd, "id");
  const back = (msg: string) => redirect(`/admin/partners/${id ?? "new"}/?error=${encodeURIComponent(msg)}`);
  const slug = str(fd, "slug");
  const name = str(fd, "name").slice(0, 120);
  const category = str(fd, "category") as ServiceCategory;
  const summary = str(fd, "summary").slice(0, 400);
  const website = httpsUrl(optStr(fd, "website"));
  const affiliateRaw = optStr(fd, "affiliateUrl");
  const affiliateUrl = httpsUrl(affiliateRaw);
  const allowed = new Set<string>([...SERVICE_COUNTRIES.map((c) => c.iso), "GLOBAL"]);
  const countries = fd.getAll("countries").map(String).filter((c) => allowed.has(c));
  const published = bool(fd, "published");

  if (!SLUG_RE.test(slug)) back("Slug: lowercase letters, numbers and hyphens only");
  if (!name || !summary) back("Name and summary are required");
  if (!SERVICE_CATEGORIES.some((c) => c.key === category)) back("Choose a category");
  if (!website) back("Website must be a full address starting with https://");
  if (affiliateRaw && !affiliateUrl) back("Affiliate link must be a full address starting with https://");
  if (!countries.length) back("Tick at least one country, or Worldwide");
  if (published && !optStr(fd, "verification")) back("Before publishing, note how you checked this provider (for example its licence number on the official register)");

  const data = {
    slug, name, category, countries, summary, website: website!, affiliateUrl,
    sponsored: bool(fd, "sponsored"), verification: optStr(fd, "verification"), verifiedOn: date(fd, "verifiedOn"),
    published, sortOrder: Number(str(fd, "sortOrder")) || 0,
  };
  try {
    const p = id ? await prisma.serviceProvider.update({ where: { id }, data }) : await prisma.serviceProvider.create({ data });
    await audit(user.id, "provider.save", "ServiceProvider", p.id);
    redirect(`/admin/partners/${p.id}/?ok=Saved`);
  } catch (e) {
    if (isRedirect(e)) throw e;
    back("Could not save: that slug is already used");
  }
}

export async function deleteProvider(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const gone = await prisma.serviceProvider.delete({ where: { id } });
  await audit(user.id, "provider.delete", "ServiceProvider", id, { slug: gone.slug }); // keeps the deploy import from re-creating it
  redirect("/admin/partners/?ok=Deleted");
}

const APP_STATUSES = ["NEW", "REVIEWED", "LISTED", "DECLINED"];

/** Marks a listing application as reviewed, listed or declined. */
export async function setApplicationStatus(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!APP_STATUSES.includes(status)) redirect("/admin/partners/");
  await prisma.partnerApplication.update({ where: { id }, data: { status } });
  await audit(user.id, "partner-application.status", "PartnerApplication", id, { status });
  redirect("/admin/partners/?ok=Application%20updated#applications");
}
