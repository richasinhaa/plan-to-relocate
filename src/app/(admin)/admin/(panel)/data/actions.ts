"use server";

import { redirect } from "next/navigation";
import type { CostCategory, SourceType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, requireUser } from "@/lib/auth";
import { audit, date, optStr, str } from "@/lib/admin";

const back = (q: string, scope: string) => redirect(`/admin/data/?${scope}&${q}`);

export async function addFigure(fd: FormData) {
  const user = await requireUser(can.editData);
  const cityId = optStr(fd, "cityId");
  const countryId = optStr(fd, "countryId");
  const scope = cityId ? `city=${cityId}` : `country=${countryId}`;
  const value = Number(str(fd, "value"));
  const url = str(fd, "sourceUrl");
  const retrievedOn = date(fd, "retrievedOn");
  if (!cityId && !countryId) back("error=Choose a city or country", scope);
  if (!Number.isFinite(value) || value < 0) back("error=Enter a valid value", scope);
  if (!/^https?:\/\//.test(url)) back("error=Every figure needs a source URL", scope);
  if (!str(fd, "sourceName") || !str(fd, "referencePeriod") || !retrievedOn) back("error=Source name, reference period and retrieved date are required", scope);
  const definitionId = str(fd, "definitionId");
  const previous = await prisma.costItem.findFirst({ where: { definitionId, cityId, countryId: cityId ? null : countryId, status: "VERIFIED" } });
  const low = optStr(fd, "valueLow");
  const high = optStr(fd, "valueHigh");
  const item = await prisma.costItem.create({
    data: {
      definitionId,
      cityId,
      countryId: cityId ? null : countryId,
      value,
      valueLow: low ? Number(low) : null,
      valueHigh: high ? Number(high) : null,
      currencyCode: str(fd, "currencyCode").toUpperCase(),
      sourceType: str(fd, "sourceType") as SourceType,
      sourceName: str(fd, "sourceName"),
      sourceUrl: url,
      sourceLicence: optStr(fd, "sourceLicence"),
      referencePeriod: str(fd, "referencePeriod"),
      retrievedOn: retrievedOn!,
      method: optStr(fd, "method"),
      supersedesId: previous?.id ?? null,
      createdById: user.id,
    },
  });
  await audit(user.id, "costItem.create", "CostItem", item.id);
  back("ok=Figure added as draft. It appears publicly once verified.", scope);
}

export async function verifyFigure(fd: FormData) {
  const user = await requireUser(can.verifyData);
  const id = str(fd, "id");
  const item = await prisma.costItem.findUnique({ where: { id } });
  if (!item) redirect("/admin/data/");
  const scope = item.cityId ? `city=${item.cityId}` : `country=${item.countryId}`;
  await prisma.$transaction([
    prisma.costItem.update({ where: { id }, data: { status: "VERIFIED", verifiedById: user.id, verifiedAt: new Date() } }),
    ...(item.supersedesId ? [prisma.costItem.update({ where: { id: item.supersedesId }, data: { status: "RETIRED" } })] : []),
  ]);
  await audit(user.id, "costItem.verify", "CostItem", id);
  back("ok=Figure verified", scope);
}

export async function retireFigure(fd: FormData) {
  const user = await requireUser(can.editData);
  const id = str(fd, "id");
  const item = await prisma.costItem.update({ where: { id }, data: { status: "RETIRED" } });
  await audit(user.id, "costItem.retire", "CostItem", id);
  back("ok=Figure retired", item.cityId ? `city=${item.cityId}` : `country=${item.countryId}`);
}

export async function saveDefinition(fd: FormData) {
  const user = await requireUser(can.editData);
  const key = str(fd, "key").toLowerCase();
  if (!/^[a-z0-9_]+$/.test(key)) redirect("/admin/data/definitions/?error=Key can only use lowercase letters, numbers and underscores");
  const data = { label: str(fd, "label"), category: str(fd, "category") as CostCategory, unit: str(fd, "unit"), description: optStr(fd, "description") };
  const d = await prisma.costItemDefinition.upsert({ where: { key }, update: data, create: { key, ...data } });
  await audit(user.id, "costDefinition.save", "CostItemDefinition", d.id);
  redirect("/admin/data/definitions/?ok=Saved");
}
