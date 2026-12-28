import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * One infographic per guide, in src/content/infographics/<n>-<slug>.json. It is drawn at the middle of the
 * guide and as a 1000×1500 image for Pinterest. Every figure in it must appear in the guide's own text
 * (scripts/check-infographics.mjs checks this), so it is as current and as sourced as the guide.
 */
type Base = {
  /** "<n>-<slug>", the guide's file name without .json. */
  article: string;
  pillar: string;
  slug: string;
  title: string;
  subtitle?: string;
  /** Short attribution, e.g. "IRS and SSA". */
  source: string;
  /** When the figures were true, e.g. "December 2026"; left out for a guide with no dated figures. */
  asOf?: string;
};

export type Infographic =
  | (Base & { type: "stats"; items: { value: string; label: string; note?: string }[] })
  | (Base & { type: "steps"; items: { title: string; text?: string }[] })
  | (Base & { type: "compare"; columns: [string, string]; rows: { label: string; a: string; b: string }[] })
  | (Base & { type: "checklist"; items: { text: string }[] });

const DIR = path.join(process.cwd(), "src/content/infographics");
let byRef: Map<string, Infographic> | null = null;

function load(): Map<string, Infographic> {
  const m = new Map<string, Infographic>();
  let files: string[] = [];
  try {
    files = readdirSync(DIR).filter((f) => f.endsWith(".json"));
  } catch {
    return m;
  }
  for (const f of files) {
    try {
      const ig = JSON.parse(readFileSync(path.join(DIR, f), "utf8")) as Infographic;
      m.set(`${ig.pillar}/${ig.slug}`, ig);
    } catch {
      // a broken file only loses its own infographic
    }
  }
  return m;
}

/** The infographic for a guide (pillar as stored, e.g. "MONEY"), if it has one. */
export function infographicFor(pillar: string, slug: string): Infographic | null {
  byRef ??= load();
  return byRef.get(`${pillar}/${slug}`) ?? null;
}

/** Public URL of a guide's infographic image. */
export const infographicPath = (pillarSlug: string, slug: string) => `/infographic/${pillarSlug}/${slug}.jpg`;
