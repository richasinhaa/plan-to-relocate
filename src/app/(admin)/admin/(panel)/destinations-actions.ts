"use server";

import { redirect } from "next/navigation";
import type { ContentStatus, Region, UnitSystem } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, bool, json, optStr, reviewByFrom, SLUG_RE, str } from "@/lib/admin";
import { CITY_GUIDE_SECTIONS, type CityGuide } from "@/lib/guide";
import { MIN_CITY_GUIDE_SECTIONS } from "@/lib/site";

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
    const c = id ? await prisma.country.update({ where: { id }, data }) : await prisma.country.create({ data });
    await audit(user.id, id ? "country.update" : "country.create", "Country", c.id);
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
    const c = id ? await prisma.city.update({ where: { id }, data }) : await prisma.city.create({ data });
    await audit(user.id, id ? "city.update" : "city.create", "City", c.id);
    back("cities", c.id, "ok=Saved");
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    back("cities", id ?? "new", "error=Could not save: the slug may already be in use");
  }
}
