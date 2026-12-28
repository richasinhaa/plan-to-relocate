"use server";

import { redirect } from "next/navigation";
import type { ContentStatus, Region, UnitSystem } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, bool, json, optStr, reviewByFrom, SLUG_RE, str } from "@/lib/admin";
import { CITY_GUIDE_SECTIONS, type CityGuide } from "@/lib/guide";
import { MIN_CITY_GUIDE_SECTIONS } from "@/lib/site";
import { pingIndexNow } from "@/lib/indexnow";

const back = (kind: string, id: string, q: string) => redirect(`/admin/${kind}/${id}/?${q}`);
type KV = { key: string; value: string };
const toObject = (rows: KV[]) => Object.fromEntries(rows.filter((r) => r.key && r.value).map((r) => [r.key, r.value]));

export async function saveCountry(fd: FormData) {
  const user = await requireUser(can.editDestinations);
  const id = optStr(fd, "id");
  const slug = str(fd, "slug");
  const name = str(fd, "name");
  if (!name || !SLUG_RE.test(slug)) back("countries", id ?? "new", "error=Name and a valid slug are required");
  const status = str(fd, "status") as ContentStatus;
  const overview = optStr(fd, "overview");
  if (status === "PUBLISHED" && !overview) back("countries", id ?? "new", "error=Write the overview before publishing, so no empty country pages go live");
  const data = {
    slug,
    name,
    isoCode: str(fd, "isoCode").toUpperCase(),
    region: str(fd, "region") as Region,
    currencyCode: str(fd, "currencyCode").toUpperCase(),
    units: (str(fd, "units") || "METRIC") as UnitSystem,
    overview,
    snapshot: toObject(json<KV[]>(fd, "snapshot", [])),
    officialLinks: json<{ label: string; url: string }[]>(fd, "officialLinks", []).filter((l) => l.label && l.url),
    status,
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
    ...(bool(fd, "substantive") || (status === "PUBLISHED" && !id) ? { lastSubstantiveAt: new Date(), reviewBy: reviewByFrom(new Date(), 3) } : {}),
  };
  try {
    const before = id ? await prisma.country.findUnique({ where: { id }, select: { status: true } }) : null;
    const c = id ? await prisma.country.update({ where: { id }, data }) : await prisma.country.create({ data });
    await audit(user.id, id ? "country.update" : "country.create", "Country", c.id);
    // Tell search engines about a newly live or substantively changed page.
    if (status === "PUBLISHED" && (before?.status !== "PUBLISHED" || bool(fd, "substantive"))) await pingIndexNow([`/countries/${c.slug}/`, "/countries/"]);
    back("countries", c.id, "ok=Saved");
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    back("countries", id ?? "new", "error=Could not save: slug or ISO code may already be in use");
  }
}

export async function saveCity(fd: FormData) {
  const user = await requireUser(can.editDestinations);
  const id = optStr(fd, "id");
  const slug = str(fd, "slug");
  const name = str(fd, "name");
  if (!name || !SLUG_RE.test(slug)) back("cities", id ?? "new", "error=Name and a valid slug are required");
  const guide: CityGuide = {};
  for (const s of CITY_GUIDE_SECTIONS) {
    const v = str(fd, `guide_${s.key}`);
    if (v) guide[s.key] = v;
  }
  const status = str(fd, "status") as ContentStatus;
  const filled = CITY_GUIDE_SECTIONS.filter((s) => guide[s.key]).length;
  if (status === "PUBLISHED" && filled < MIN_CITY_GUIDE_SECTIONS)
    back("cities", id ?? "new", `error=Write at least ${MIN_CITY_GUIDE_SECTIONS} guide sections before publishing (currently ${filled}), so no thin city pages go live`);
  const data = {
    slug,
    name,
    countryId: str(fd, "countryId"),
    timeZone: str(fd, "timeZone"),
    guide: guide as object,
    snapshot: toObject(json<KV[]>(fd, "snapshot", [])),
    status,
    dataPagePublished: bool(fd, "dataPagePublished"),
    metaTitle: optStr(fd, "metaTitle"),
    metaDescription: optStr(fd, "metaDescription"),
    ...(bool(fd, "substantive") || (status === "PUBLISHED" && !id) ? { lastSubstantiveAt: new Date(), reviewBy: reviewByFrom(new Date(), 6) } : {}),
  };
  try {
    const before = id ? await prisma.city.findUnique({ where: { id }, select: { status: true, dataPagePublished: true } }) : null;
    const c = id ? await prisma.city.update({ where: { id }, data }) : await prisma.city.create({ data });
    await audit(user.id, id ? "city.update" : "city.create", "City", c.id);
    if (status === "PUBLISHED") {
      const fresh = before?.status !== "PUBLISHED" || bool(fd, "substantive");
      const paths = fresh ? [`/cities/${c.slug}/`, "/cities/"] : [];
      if (data.dataPagePublished && (fresh || !before?.dataPagePublished)) paths.push(`/cities/${c.slug}/cost-of-living/`);
      await pingIndexNow(paths);
    }
    back("cities", c.id, "ok=Saved");
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    back("cities", id ?? "new", "error=Could not save: the slug may already be in use");
  }
}

/** Publish every draft city and country that has its guide written. Pages without content stay drafts. */
export async function publishAllDestinations(fd: FormData) {
  const user = await requireUser(can.editDestinations);
  const kind = str(fd, "kind") === "countries" ? "countries" : "cities";
  const now = new Date();
  let done = 0;
  let skipped = 0;
  const live: string[] = [];
  if (kind === "countries") {
    const drafts = await prisma.country.findMany({ where: { status: "DRAFT" }, select: { id: true, slug: true, overview: true } });
    for (const c of drafts) {
      if (!c.overview?.trim()) { skipped++; continue; }
      await prisma.country.update({ where: { id: c.id }, data: { status: "PUBLISHED", lastSubstantiveAt: now, reviewBy: reviewByFrom(now, 3) } });
      await audit(user.id, "country.publish", "Country", c.id);
      live.push(`/countries/${c.slug}/`);
      done++;
    }
  } else {
    const drafts = await prisma.city.findMany({ where: { status: "DRAFT" }, select: { id: true, slug: true, guide: true, dataPagePublished: true } });
    for (const c of drafts) {
      const g = (c.guide ?? {}) as CityGuide;
      const filled = CITY_GUIDE_SECTIONS.filter((s) => typeof g[s.key] === "string" && g[s.key]!.trim()).length;
      if (filled < MIN_CITY_GUIDE_SECTIONS) { skipped++; continue; }
      await prisma.city.update({ where: { id: c.id }, data: { status: "PUBLISHED", lastSubstantiveAt: now, reviewBy: reviewByFrom(now, 6) } });
      await audit(user.id, "city.publish", "City", c.id);
      live.push(`/cities/${c.slug}/`, ...(c.dataPagePublished ? [`/cities/${c.slug}/cost-of-living/`] : []));
      done++;
    }
  }
  if (live.length) await pingIndexNow([...live, `/${kind}/`]);
  const msg = `Published ${done}.` + (skipped ? ` ${skipped} still need their guide written first.` : "");
  redirect(`/admin/${kind}/?ok=${encodeURIComponent(msg)}`);
}
