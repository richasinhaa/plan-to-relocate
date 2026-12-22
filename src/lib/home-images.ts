import type { ServiceCategory } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { CardImage } from "@/components/ui";

/** Service categories featured on the homepage, in display order. */
export const HOME_SERVICE_CATEGORIES: ServiceCategory[] = ["MOVERS", "HEALTH_INSURANCE", "RENTAL_AGENTS", "IMMIGRATION_ADVICE", "MONEY_TRANSFER", "PET_RELOCATION"];

/** Destination order on the homepage: the owner's market priority, then anything else published. */
export const COUNTRY_PRIORITY = ["united-states", "canada", "united-kingdom", "germany", "ireland", "netherlands", "portugal", "united-arab-emirates", "singapore", "australia"];

export const COUNTRY_SHORT: Record<string, string> = { "united-states": "USA", "united-kingdom": "UK", "united-arab-emirates": "UAE" };

export type HomeImageSlot = { key: string; label: string; hint: string };

export function homeImageSlots(countries: { slug: string; name: string }[], serviceLabel: (k: ServiceCategory) => string): HomeImageSlot[] {
  return [
    { key: "hero", label: "Hero (top of homepage)", hint: "Wide photo, at least 1600×1000. The left side sits behind text, so keep the subject on the right." },
    ...countries.map((c) => ({ key: `country:${c.slug}`, label: `Destination: ${c.name}`, hint: "Landscape, at least 800×600. A recognizable skyline or landmark." })),
    ...HOME_SERVICE_CATEGORIES.map((k) => ({ key: `service:${k}`, label: `Service: ${serviceLabel(k)}`, hint: "Landscape, at least 800×500." })),
    { key: "newsletter", label: "Email sign-up band", hint: "Portrait or square, at least 800×800." },
  ];
}

/** Resolves the homepage photo slots to images. Missing or deleted media simply leave the slot empty. */
export async function homeImages(): Promise<Record<string, CardImage>> {
  const s = await prisma.siteSettings.findUnique({ where: { id: "singleton" }, select: { homeImages: true } });
  const map = (s?.homeImages ?? {}) as Record<string, string>;
  const ids = [...new Set(Object.values(map).filter((v) => typeof v === "string" && v))];
  if (!ids.length) return {};
  const media = await prisma.media.findMany({ where: { id: { in: ids } }, select: { id: true, url: true, alt: true, width: true, height: true } });
  const byId = new Map(media.map((m) => [m.id, m]));
  return Object.fromEntries(Object.entries(map).map(([k, id]) => [k, byId.get(id) ?? null]));
}
