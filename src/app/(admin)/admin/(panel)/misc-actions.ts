"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import type { ContentStatus, Pillar, Role, SourceType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, bool, json, optStr, reviewByFrom, SLUG_RE, str } from "@/lib/admin";
import { MIN_ARTICLES_FOR_HUB, pillarInfo } from "@/lib/site";
import { pingIndexNow } from "@/lib/indexnow";

function isRedirect(e: unknown) {
  return (e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT");
}

// ── Comparisons ──
export async function saveComparison(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = optStr(fd, "id");
  const cityAId = str(fd, "cityAId");
  const cityBId = str(fd, "cityBId");
  if (cityAId === cityBId) redirect(`/admin/comparisons/${id ?? "new"}/?error=Choose two different cities`);
  const [a, b] = await Promise.all([prisma.city.findUnique({ where: { id: cityAId } }), prisma.city.findUnique({ where: { id: cityBId } })]);
  const slug = `${a!.slug}-vs-${b!.slug}`;
  const sections = { cost: str(fd, "s_cost"), housing: str(fd, "s_housing"), lifestyle: str(fd, "s_lifestyle"), career: str(fd, "s_career") };
  const status = str(fd, "status") as ContentStatus;
  const filled = Object.values(sections).filter(Boolean).length;
  if (status === "PUBLISHED" && (filled < 3 || !str(fd, "verdict")))
    redirect(`/admin/comparisons/${id ?? "new"}/?error=Write the short answer and at least 3 sections before publishing`);
  const keyword = str(fd, "primaryKeyword").toLowerCase();
  const data = {
    slug, cityAId, cityBId, sections, status,
    verdict: optStr(fd, "verdict"),
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
    ...(bool(fd, "substantive") || status === "PUBLISHED" ? { lastSubstantiveAt: new Date(), reviewBy: reviewByFrom(new Date(), 6) } : {}),
  };
  try {
    const before = id ? await prisma.comparison.findUnique({ where: { id }, select: { status: true } }) : null;
    const c = id ? await prisma.comparison.update({ where: { id }, data }) : await prisma.comparison.create({ data });
    if (status === "PUBLISHED" && (before?.status !== "PUBLISHED" || bool(fd, "substantive"))) await pingIndexNow([`/compare/${c.slug}/`, "/compare/"]);
    const sources = json<{ title: string; publisher: string; url: string; sourceType: string; accessedOn: string }[]>(fd, "sources", []).filter((s) => s.title && s.url);
    await prisma.source.deleteMany({ where: { comparisonId: c.id } });
    if (sources.length)
      await prisma.source.createMany({
        data: sources.map((s) => ({ comparisonId: c.id, title: s.title, publisher: s.publisher || new URL(s.url).hostname, url: s.url, sourceType: s.sourceType as SourceType, accessedOn: s.accessedOn ? new Date(s.accessedOn) : new Date() })),
      });
    await prisma.keywordTarget.deleteMany({ where: { comparisonId: c.id } });
    if (keyword) {
      const owner = await prisma.keywordTarget.findUnique({ where: { keyword } });
      if (owner) redirect(`/admin/comparisons/${c.id}/?error=${encodeURIComponent(`Saved, but "${keyword}" is already assigned to another page`)}`);
      await prisma.keywordTarget.create({ data: { keyword, comparisonId: c.id, market: "GLOBAL", intent: "commercial-investigation", secondary: [] } });
    }
    await audit(user.id, "comparison.save", "Comparison", c.id);
    redirect(`/admin/comparisons/${c.id}/?ok=Saved`);
  } catch (e) {
    if (isRedirect(e)) throw e;
    redirect(`/admin/comparisons/${id ?? "new"}/?error=Could not save: this pair may already exist`);
  }
}

// ── Authors ──
export async function saveAuthor(fd: FormData) {
  const user = await requireUser(can.publish);
  const id = optStr(fd, "id");
  const slug = str(fd, "slug");
  if (!SLUG_RE.test(slug) || !str(fd, "name") || !str(fd, "bio")) redirect(`/admin/authors/${id ?? "new"}/?error=Name, slug and bio are required`);
  const links = Object.fromEntries(json<{ key: string; value: string }[]>(fd, "links", []).filter((l) => l.key && l.value).map((l) => [l.key, l.value]));
  const data = {
    slug, name: str(fd, "name"), role: str(fd, "role"), bio: str(fd, "bio"), credentials: optStr(fd, "credentials"), isTeam: bool(fd, "isTeam"),
    expertise: str(fd, "expertise").split(",").map((s) => s.trim()).filter(Boolean), links, userId: optStr(fd, "userId"),
    ...(fd.has("photoId") ? { photoId: optStr(fd, "photoId") } : {}),
  };
  try {
    const a = id ? await prisma.author.update({ where: { id }, data }) : await prisma.author.create({ data });
    await audit(user.id, "author.save", "Author", a.id);
    redirect(`/admin/authors/${a.id}/?ok=Saved`);
  } catch (e) {
    if (isRedirect(e)) throw e;
    redirect(`/admin/authors/${id ?? "new"}/?error=Could not save: slug or linked user already in use`);
  }
}

// ── Sections (pillar hubs) ──
export async function saveSection(fd: FormData) {
  const user = await requireUser(can.publish);
  const pillar = str(fd, "pillar") as Pillar;
  const info = pillarInfo(pillar);
  const published = bool(fd, "published");
  if (published) {
    const n = await prisma.article.count({ where: { pillar, status: "PUBLISHED" } });
    if (n < MIN_ARTICLES_FOR_HUB) redirect(`/admin/sections/?error=${encodeURIComponent(`${info.title} needs at least ${MIN_ARTICLES_FOR_HUB} published article${MIN_ARTICLES_FOR_HUB === 1 ? "" : "s"} before it can go live (has ${n}). This avoids empty categories.`)}`);
  }
  const data = { slug: info.slug, title: str(fd, "title") || info.title, intro: str(fd, "intro"), metaTitle: str(fd, "metaTitle") || info.title, metaDescription: str(fd, "metaDescription") || info.description, published };
  await prisma.pillarHub.upsert({ where: { pillar }, update: data, create: { pillar, ...data } });
  await audit(user.id, "section.save", "PillarHub", pillar);
  redirect("/admin/sections/?ok=Saved");
}

// ── Exchange rates ──
export async function addRate(fd: FormData) {
  const user = await requireUser(can.editData);
  const rate = Number(str(fd, "rate"));
  const asOf = str(fd, "asOf");
  if (!(rate > 0) || !asOf || !str(fd, "source")) redirect("/admin/rates/?error=Rate, date and source are required");
  try {
    const r = await prisma.exchangeRate.create({
      data: { base: str(fd, "base").toUpperCase(), quote: str(fd, "quote").toUpperCase(), rate, asOf: new Date(asOf), source: str(fd, "source"), sourceUrl: optStr(fd, "sourceUrl") },
    });
    await audit(user.id, "rate.add", "ExchangeRate", r.id);
  } catch {
    redirect("/admin/rates/?error=A rate for this pair and date already exists");
  }
  redirect("/admin/rates/?ok=Rate added");
}

// ── Redirects ──
export async function addRedirect(fd: FormData) {
  const user = await requireUser(can.publish);
  const norm = (p: string) => (p.startsWith("/") ? p : `/${p}`).replace(/\/?$/, "/");
  const from = norm(str(fd, "fromPath"));
  const to = str(fd, "toPath").startsWith("http") ? str(fd, "toPath") : norm(str(fd, "toPath"));
  if (from === to) redirect("/admin/redirects/?error=From and to are the same");
  const loop = await prisma.redirect.findUnique({ where: { fromPath: to } });
  if (loop) redirect("/admin/redirects/?error=The target is itself redirected; point to the final URL to avoid chains");
  const r = await prisma.redirect.upsert({ where: { fromPath: from }, update: { toPath: to, auto: false }, create: { fromPath: from, toPath: to, auto: false } });
  await audit(user.id, "redirect.save", "Redirect", r.id);
  redirect("/admin/redirects/?ok=Saved");
}
export async function deleteRedirect(fd: FormData) {
  const user = await requireUser(can.publish);
  await prisma.redirect.delete({ where: { id: str(fd, "id") } });
  await audit(user.id, "redirect.delete", "Redirect", str(fd, "id"));
  redirect("/admin/redirects/?ok=Deleted");
}

// ── Users ──
export async function createUser(fd: FormData) {
  const admin = await requireUser(can.manageUsers);
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!email.includes("@") || password.length < 8) redirect("/admin/users/?error=Enter an email and a temporary password of at least 8 characters");
  try {
    const u = await prisma.user.create({ data: { email, name: optStr(fd, "name"), role: str(fd, "role") as Role, passwordHash: await bcrypt.hash(password, 12) } });
    await audit(admin.id, "user.create", "User", u.id);
  } catch {
    redirect("/admin/users/?error=A user with that email already exists");
  }
  redirect("/admin/users/?ok=User created. Share the temporary password securely and ask them to change it under Account.");
}
export async function updateUser(fd: FormData) {
  const admin = await requireUser(can.manageUsers);
  const id = str(fd, "id");
  if (id === admin.id) redirect("/admin/users/?error=You can't change your own role or access here");
  await prisma.user.update({ where: { id }, data: { role: str(fd, "role") as Role, active: bool(fd, "active") } });
  await audit(admin.id, "user.update", "User", id);
  redirect("/admin/users/?ok=Updated");
}
export async function changePassword(fd: FormData) {
  const user = await requireUser();
  const current = str(fd, "current");
  const next = str(fd, "next");
  const u = await prisma.user.findUnique({ where: { id: user.id } });
  if (!u?.passwordHash || !(await bcrypt.compare(current, u.passwordHash))) redirect("/admin/account/?error=Current password is incorrect");
  if (next.length < 8) redirect("/admin/account/?error=New password must be at least 8 characters");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  await audit(user.id, "user.password", "User", user.id);
  redirect("/admin/account/?ok=Password changed");
}

// ── Settings & ads ──
export async function saveSettings(fd: FormData) {
  const user = await requireUser(can.manageSettings);
  const email = str(fd, "contactEmail");
  if (!email.includes("@")) redirect("/admin/settings/?error=Enter a valid contact email");
  // Homepage photos: fields named home_<slot>, each a Media id (empty = no photo).
  const picked = [...fd.keys()].filter((k) => k.startsWith("home_")).map((k) => [k.slice(5), str(fd, k)] as const).filter(([, v]) => v);
  const known = new Set((await prisma.media.findMany({ where: { id: { in: picked.map(([, v]) => v) } }, select: { id: true } })).map((m) => m.id));
  const homeImages = Object.fromEntries(picked.filter(([, v]) => known.has(v)));
  const site = { contactEmail: email, siteTagline: str(fd, "siteTagline") || "Your World. Your Next Move.", homeImages };
  await prisma.siteSettings.upsert({ where: { id: "singleton" }, update: site, create: { id: "singleton", ...site } });
  const pub = str(fd, "publisherId");
  if (pub && !/^ca-pub-\d{10,20}$/.test(pub)) redirect("/admin/settings/?error=Publisher ID should look like ca-pub-1234567890123456");
  const positions = ["article-top", "article-mid", "article-end", "guide-mid", "data-end", "hub-mid", "tool-end"];
  const slots = Object.fromEntries(positions.map((p) => [p, str(fd, `slot_${p}`)]).filter(([, v]) => v));
  const adFree = str(fd, "adFreePaths").split("\n").map((s) => s.trim()).filter((s) => s.startsWith("/"));
  await prisma.adSettings.upsert({
    where: { id: "singleton" },
    update: { enabled: bool(fd, "adsEnabled"), publisherId: pub || null, templateSlots: slots, adFreePaths: adFree },
    create: { id: "singleton", enabled: bool(fd, "adsEnabled"), publisherId: pub || null, templateSlots: slots, adFreePaths: adFree },
  });
  await audit(user.id, "settings.save", "SiteSettings", "singleton");
  redirect("/admin/settings/?ok=Settings saved");
}

export async function testEmail(fd: FormData) {
  const user = await requireUser(can.manageSettings);
  const to = str(fd, "to");
  if (!to.includes("@")) redirect("/admin/settings/?error=Enter an email address for the test#email");
  const { sendTestEmail } = await import("@/lib/email");
  const problem = await sendTestEmail(to);
  await audit(user.id, "settings.testEmail", "SiteSettings", "singleton");
  if (problem) redirect(`/admin/settings/?error=${encodeURIComponent(`Test email not sent. ${problem}`)}#email`);
  redirect(`/admin/settings/?ok=${encodeURIComponent(`Test email accepted by Resend for ${to}. If it isn't in the inbox within a few minutes, check spam and Resend → Emails.`)}#email`);
}

/** Sends every URL in the sitemap to IndexNow at once: use after a batch of changes, such as the weekly figure refresh. */
export async function submitSitemapToIndexNow() {
  const user = await requireUser(can.manageSettings);
  const { isIndexable } = await import("@/lib/site");
  if (!isIndexable()) redirect(`/admin/settings/?error=${encodeURIComponent("This site is set to hidden from search engines (SITE_INDEXABLE), so nothing was sent.")}#search-engines`);
  const [{ default: sitemap }, { submitIndexNow }] = await Promise.all([import("@/app/sitemap"), import("@/lib/indexnow")]);
  const urls = (await sitemap()).map((e) => e.url);
  const r = await submitIndexNow([...urls, "/llms.txt"]);
  await audit(user.id, "seo.indexnow.all", "SiteSettings", "singleton");
  if (r.error) redirect(`/admin/settings/?error=${encodeURIComponent(`IndexNow refused the list (HTTP ${r.status ?? "none"}): ${r.error}`)}#search-engines`);
  redirect(`/admin/settings/?ok=${encodeURIComponent(`Sent ${r.sent} pages to Bing and the other IndexNow engines (HTTP ${r.status}).`)}#search-engines`);
}
