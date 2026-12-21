import type { Pillar } from "@prisma/client";

export const SITE_NAME = "PlanToRelocate";
export const SITE_TAGLINE = "Your World. Your Next Move.";
export const SITE_DESCRIPTION =
  "Make informed decisions about where to live, work and relocate, with sourced, dated cost-of-living data and practical planning tools.";

export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

/**
 * Production is open to search engines by default. Set SITE_INDEXABLE=false to hide a site (e.g. a staging copy);
 * local development is never indexable unless SITE_INDEXABLE=true.
 */
export function isIndexable(): boolean {
  const v = process.env.SITE_INDEXABLE?.trim().toLowerCase();
  if (v) return v === "true";
  return process.env.NODE_ENV === "production";
}

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export type PillarInfo = { pillar: Pillar; slug: string; title: string; short: string; description: string };

export const PILLARS: PillarInfo[] = [
  { pillar: "WHERE_TO_LIVE", slug: "where-to-live", title: "Where to Live", short: "Where to live", description: "Compare countries and cities by cost, quality of life, safety and opportunity." },
  { pillar: "COST_OF_LIVING", slug: "cost-of-living", title: "Cost of Living", short: "Cost of living", description: "What it really costs to live in cities around the world, with sourced and dated figures." },
  { pillar: "RELOCATION", slug: "relocation", title: "Relocation", short: "Relocation", description: "Plan an international or domestic move: budgets, checklists, timelines and practical advice." },
  { pillar: "HOUSING", slug: "housing", title: "Housing", short: "Housing", description: "Rents, buying costs and how to find a home when you move." },
  { pillar: "CAREER", slug: "career", title: "Career", short: "Career", description: "Salaries, job markets and working abroad." },
  { pillar: "MONEY", slug: "money", title: "Money", short: "Money", description: "Relocation budgets, savings and everyday financial planning. General information, not advice." },
  { pillar: "EDUCATION", slug: "education", title: "Education & Family", short: "Education", description: "Schools, childcare, universities and moving with children." },
  { pillar: "LIFESTYLE", slug: "lifestyle", title: "Lifestyle", short: "Lifestyle", description: "Quality of life, healthcare, transport, climate and daily living." },
];

export function pillarBySlug(slug: string): PillarInfo | undefined {
  return PILLARS.find((p) => p.slug === slug);
}
export function pillarInfo(pillar: Pillar): PillarInfo {
  return PILLARS.find((p) => p.pillar === pillar)!;
}

export const REGION_LABELS: Record<string, string> = {
  NORTH_AMERICA: "North America",
  EUROPE: "Europe",
  MIDDLE_EAST: "Middle East",
  ASIA_PACIFIC: "Asia-Pacific",
  OTHER: "Other",
};

export const CATEGORY_LABELS: Record<string, string> = {
  HOUSING: "Housing",
  UTILITIES: "Utilities",
  TRANSPORT: "Transport",
  GROCERIES: "Groceries",
  DINING: "Eating out",
  HEALTHCARE: "Healthcare",
  CHILDCARE: "Childcare",
  EDUCATION: "Education",
  LEISURE: "Leisure",
  TAXES_AND_FEES: "Taxes & fees",
  SALARIES: "Salaries",
};

/** Minimum verified figures before a city's cost-of-living page goes public (Phase 3 §12). */
export const MIN_FIGURES_FOR_DATA_PAGE = 15;
export const MIN_CATEGORIES_FOR_DATA_PAGE = 5;
/** City vs City needs fewer: it shows only matching official figures and marks the rest n/a. */
export const MIN_FIGURES_FOR_COMPARISON = 4;
export const MIN_CATEGORIES_FOR_COMPARISON = 2;

/** A section (pillar hub) goes live once it has at least this many published articles (owner rule: show sections from the first article). */
export const MIN_ARTICLES_FOR_HUB = 1;
/** AdSense readiness target before applying (Phase 1 §6.3). */
export const MIN_ARTICLES_FOR_ADSENSE = 40;
/** Articles shorter than this are flagged as possibly thin. */
export const MIN_ARTICLE_WORDS = 700;
/** City guides need at least this many researched sections before publishing. */
export const MIN_CITY_GUIDE_SECTIONS = 3;
