import { prisma } from "@/lib/db";
import type { Figure } from "./city-compare";

export type CityFigures = { slug: string; name: string; currency: string; figures: Figure[] };

/** Published cities with their verified cost figures, as the comparison tool and comparison pages use them. */
export async function cityFigures(slugs?: string[]): Promise<CityFigures[]> {
  const cities = await prisma.city.findMany({
    where: { status: "PUBLISHED", ...(slugs ? { slug: { in: slugs } } : {}) },
    include: {
      country: { select: { currencyCode: true } },
      costItems: { where: { status: "VERIFIED" }, include: { definition: true } },
    },
    orderBy: { name: "asc" },
  });
  return cities.map((c) => ({
    slug: c.slug,
    name: c.name,
    currency: c.country.currencyCode,
    figures: c.costItems.map((f) => ({
      key: f.definition.key,
      label: f.definition.label,
      category: f.definition.category,
      unit: f.definition.unit,
      value: Number(f.value),
      currency: f.currencyCode,
      sourceName: f.sourceName,
      sourceUrl: f.sourceUrl,
      referencePeriod: f.referencePeriod,
      method: f.method,
    })),
  }));
}
