import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import type { ServiceCategory, ServiceProvider } from "@prisma/client";
import { prisma } from "@/lib/db";

/** Countries with a /services/{slug}/ page, in the owner's priority order. */
export const SERVICE_COUNTRIES = [
  { slug: "united-states", iso: "US", name: "United States", inName: "the United States", short: "USA" },
  { slug: "canada", iso: "CA", name: "Canada", inName: "Canada", short: "Canada" },
  { slug: "united-kingdom", iso: "GB", name: "United Kingdom", inName: "the UK", short: "UK" },
  { slug: "germany", iso: "DE", name: "Germany", inName: "Germany", short: "Germany" },
  { slug: "united-arab-emirates", iso: "AE", name: "United Arab Emirates", inName: "the UAE", short: "UAE" },
  { slug: "singapore", iso: "SG", name: "Singapore", inName: "Singapore", short: "Singapore" },
  { slug: "australia", iso: "AU", name: "Australia", inName: "Australia", short: "Australia" },
] as const;
export type ServiceCountry = (typeof SERVICE_COUNTRIES)[number];
export const serviceCountry = (slug: string) => SERVICE_COUNTRIES.find((c) => c.slug === slug);

export const SERVICE_CATEGORIES: { key: ServiceCategory; label: string; blurb: string }[] = [
  { key: "MOVERS", label: "Movers and shipping", blurb: "Moving your belongings, by sea, air or road." },
  { key: "RELOCATION_COMPANIES", label: "Relocation companies", blurb: "Help with house-hunting, schools and settling in." },
  { key: "HEALTH_INSURANCE", label: "Health insurance", blurb: "Cover for the gap before public or employer plans start, or instead of them." },
  { key: "MONEY_TRANSFER", label: "Money transfer", blurb: "Moving money between currencies and countries." },
  { key: "BANKING", label: "Banking", blurb: "Opening an account as a newcomer." },
  { key: "IMMIGRATION_ADVICE", label: "Immigration advice", blurb: "Registered advisers and lawyers for visas and permits." },
  { key: "TAX_ADVICE", label: "Tax advice", blurb: "Advisers for tax in two countries and the year you move." },
  { key: "RENTAL_AGENTS", label: "Rental agents", blurb: "Finding and renting a home." },
  { key: "TEMPORARY_HOUSING", label: "Temporary housing", blurb: "Somewhere to stay for the first weeks." },
  { key: "PET_RELOCATION", label: "Pet relocation", blurb: "Moving pets and their paperwork." },
  { key: "OTHER", label: "Other services", blurb: "" },
];
export const categoryLabel = (k: ServiceCategory) => SERVICE_CATEGORIES.find((c) => c.key === k)?.label ?? k;

export type ServiceGuidance = {
  slug: string;
  country: string;
  isoCode: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  checks: { category: ServiceCategory; heading: string; body: string }[];
  sources: { title: string; publisher: string; url: string; sourceType: string; accessedOn: string }[];
  factCheck?: { checkedOn: string; result: string; unresolved: string[] };
};

/** Fact-checked "how to check a provider" guidance from src/content/services/{slug}.json, if it has passed checking. */
export const serviceGuidance = cache((slug: string): ServiceGuidance | null => {
  const file = path.join(process.cwd(), "src/content/services", `${slug}.json`);
  if (!existsSync(file)) return null;
  try {
    const g = JSON.parse(readFileSync(file, "utf8")) as ServiceGuidance;
    return g.factCheck?.result === "PASS" ? g : null;
  } catch {
    return null;
  }
});

export type PublicProvider = Pick<ServiceProvider, "id" | "slug" | "name" | "category" | "countries" | "summary" | "website" | "affiliateUrl" | "sponsored" | "verification" | "verifiedOn">;
const providerSelect = { id: true, slug: true, name: true, category: true, countries: true, summary: true, website: true, affiliateUrl: true, sponsored: true, verification: true, verifiedOn: true } as const;

export const providersFor = cache(async (iso: string): Promise<PublicProvider[]> =>
  prisma.serviceProvider.findMany({
    where: { published: true, countries: { hasSome: [iso, "GLOBAL"] } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: providerSelect,
  }),
);

export const providerBySlug = cache(async (slug: string): Promise<PublicProvider | null> =>
  prisma.serviceProvider.findFirst({ where: { slug, published: true }, select: providerSelect }),
);

/** Commercial links (affiliate or paid) must carry rel="sponsored"; plain listings get nofollow. */
export const providerRel = (p: Pick<PublicProvider, "affiliateUrl" | "sponsored">) =>
  p.affiliateUrl || p.sponsored ? "sponsored nofollow noopener" : "nofollow noopener";

/** Country pages that have something to show: fact-checked guidance or at least one listing. */
export async function liveServiceCountries(): Promise<ServiceCountry[]> {
  const rows = await prisma.serviceProvider.findMany({ where: { published: true }, select: { countries: true } });
  const listed = new Set(rows.flatMap((r) => r.countries));
  return SERVICE_COUNTRIES.filter((c) => serviceGuidance(c.slug) || listed.has(c.iso) || listed.has("GLOBAL"));
}
