import { cache } from "react";
import { prisma } from "@/lib/db";
import { comparisonReady } from "@/lib/data";

/** Cities the City vs City tool can actually compare (published, enough verified official figures). */
export const comparisonCityCount = cache(async (): Promise<number> => {
  const cities = await prisma.city.findMany({
    where: { status: "PUBLISHED" },
    select: { costItems: { where: { status: "VERIFIED" }, select: { definition: { select: { category: true } } } } },
  });
  return cities.filter((c) => comparisonReady(c.costItems)).length;
});
