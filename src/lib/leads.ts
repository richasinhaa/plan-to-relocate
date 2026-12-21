import { cache } from "react";
import { prisma } from "@/lib/db";
import { SERVICE_COUNTRIES } from "@/lib/services";
import type { Destination } from "@/lib/lead-options";

/** Destinations for the "moving to" list: priority countries first, then other published country guides. */
export const leadDestinations = cache(async (): Promise<Destination[]> => {
  const priority: Destination[] = SERVICE_COUNTRIES.map((c) => ({ slug: c.slug, name: c.name }));
  const rows = await prisma.country
    .findMany({ where: { status: "PUBLISHED" }, select: { slug: true, name: true }, orderBy: { name: "asc" } })
    .catch(() => []);
  const rest = rows.filter((r) => !priority.some((p) => p.slug === r.slug));
  return [...priority, ...rest];
});
