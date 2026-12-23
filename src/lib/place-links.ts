import { cache } from "react";
import { prisma } from "@/lib/db";

/** Extra spellings readers see in articles. "New York" alone is left out: in tax and DMV guides it means the state. */
const ALIASES: Record<string, string[]> = {
  "new-york": ["New York City", "NYC"],
  "united-states": ["United States"],
  "united-kingdom": ["United Kingdom"],
  "united-arab-emirates": ["United Arab Emirates", "UAE"],
  netherlands: ["Netherlands"],
};
const SKIP_NAMES = new Set(["New York"]);
const MAX_AUTO_LINKS = 6;

export type Place = { href: string; names: string[] };

/** Published city and country pages, with the names an article might use for them. Cities first: they're more specific. */
export const placeTargets = cache(async (): Promise<Place[]> => {
  const [cities, countries] = await Promise.all([
    prisma.city.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, name: true } }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, name: true } }),
  ]);
  const place = (base: string, p: { slug: string; name: string }): Place => ({
    href: `/${base}/${p.slug}/`,
    names: [...new Set([...(ALIASES[p.slug] ?? []), p.name])].filter((n) => !SKIP_NAMES.has(n)),
  });
  return [...cities.map((c) => place("cities", c)), ...countries.map((c) => place("countries", c))];
});

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Links the first plain mention of each city or country that has its own page, up to six per article, so every
 * guide points readers (and search engines) at the matching destination page. Headings, existing links, the page's
 * own place, and places the article already links to are left alone.
 */
export function linkPlaces(markdown: string, places: Place[], self?: string): string {
  if (!markdown) return markdown;
  // Hide existing links, images, inline code and URLs so nothing inside them is touched.
  const hidden: string[] = [];
  const hide = (s: string) => `\u0000${hidden.push(s) - 1}\u0000`;
  let md = markdown.replace(/!?\[[^\]]*\]\([^)]*\)|`[^`]*`|https?:\/\/\S+|\[\[[^\]]*\]\]/g, hide);
  let added = 0;
  const used = new Set<string>(); // Singapore is a city and a country: link the name once
  for (const p of places) {
    if (added >= MAX_AUTO_LINKS) break;
    if (p.href === self || markdown.includes(`](${p.href}`)) continue;
    if (p.names.some((n) => used.has(n))) continue;
    for (const name of [...p.names].sort((a, b) => b.length - a.length)) {
      const re = new RegExp(`(?<![\\w/'-])${escape(name)}(?![\\w-])`);
      // First match outside headings.
      let offset = 0;
      let done = false;
      for (const line of md.split("\n")) {
        const m = /^\s*#/.test(line) ? null : re.exec(line);
        if (m) {
          const at = offset + m.index;
          md = md.slice(0, at) + hide(`[${m[0]}](${p.href})`) + md.slice(at + m[0].length);
          added++;
          p.names.forEach((n) => used.add(n));
          done = true;
          break;
        }
        offset += line.length + 1;
      }
      if (done) break;
    }
  }
  return md.replace(/\u0000(\d+)\u0000/g, (_, i: string) => hidden[Number(i)]);
}
