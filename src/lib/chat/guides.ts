import { prisma } from "@/lib/db";
import { pillarInfo } from "@/lib/site";

/** A published guide as the chat assistant sees it. */
export type ChatGuide = {
  url: string; // site-relative, e.g. /relocation/moving-to-lisbon/
  title: string;
  description: string;
  pillar: string;
  updated: string | null; // YYYY-MM-DD
  sections: { heading: string; text: string }[];
};

const TTL_MS = 5 * 60 * 1000;
let cache: { at: number; guides: ChatGuide[] } | null = null;

/** Markdown → plain-ish text: keeps words, drops images, link targets and formatting marks. */
function plain(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`>#]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Splits a guide body at its ## / ### headings so retrieval can hand Claude the relevant part, not the whole article. */
function sectionsOf(title: string, summary: string | null, body: string, faqs: unknown): ChatGuide["sections"] {
  const out: ChatGuide["sections"] = [];
  if (summary) out.push({ heading: "Key takeaways", text: plain(summary) });
  let heading = title;
  let buf: string[] = [];
  const flush = () => {
    const text = plain(buf.join("\n"));
    if (text) out.push({ heading, text });
    buf = [];
  };
  for (const line of body.split("\n")) {
    const m = /^#{2,3}\s+(.*)$/.exec(line);
    if (m) {
      flush();
      heading = plain(m[1]);
    } else buf.push(line);
  }
  flush();
  if (Array.isArray(faqs)) {
    for (const f of faqs as { q?: unknown; a?: unknown }[]) {
      if (typeof f?.q === "string" && typeof f?.a === "string") out.push({ heading: `FAQ: ${f.q}`, text: plain(f.a) });
    }
  }
  return out;
}

/** All published guides, cached for a few minutes so a chat turn does not reload every article. */
export async function loadGuides(): Promise<ChatGuide[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.guides;
  const rows = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ pillar: "asc" }, { slug: "asc" }], // stable order keeps the cached prompt prefix identical
    select: { pillar: true, slug: true, title: true, metaDescription: true, summary: true, body: true, faqs: true, lastSubstantiveAt: true, publishedAt: true },
  });
  const guides = rows.map((a) => {
    const p = pillarInfo(a.pillar);
    const updated = a.lastSubstantiveAt ?? a.publishedAt;
    return {
      url: `/${p.slug}/${a.slug}/`,
      title: a.title,
      description: a.metaDescription ?? "",
      pillar: p.title,
      updated: updated ? updated.toISOString().slice(0, 10) : null,
      sections: sectionsOf(a.title, a.summary, a.body, a.faqs),
    };
  });
  cache = { at: Date.now(), guides };
  return guides;
}

export type ChatPlace = { kind: "city" | "country"; slug: string; name: string; country?: string };
let placeCache: { at: number; places: ChatPlace[] } | null = null;

/** Published city and country pages, so Romi knows which places the site covers (and can build comparison links). */
export async function loadPlaces(): Promise<ChatPlace[]> {
  if (placeCache && Date.now() - placeCache.at < TTL_MS) return placeCache.places;
  const [cities, countries] = await Promise.all([
    prisma.city.findMany({ where: { status: "PUBLISHED" }, orderBy: { slug: "asc" }, select: { slug: true, name: true, country: { select: { name: true } } } }),
    prisma.country.findMany({ where: { status: "PUBLISHED" }, orderBy: { slug: "asc" }, select: { slug: true, name: true } }),
  ]);
  const places: ChatPlace[] = [
    ...cities.map((c) => ({ kind: "city" as const, slug: c.slug, name: c.name, country: c.country.name })),
    ...countries.map((c) => ({ kind: "country" as const, slug: c.slug, name: c.name })),
  ];
  placeCache = { at: Date.now(), places };
  return places;
}

const STOP = new Set(
  "a an the and or but if of to in on at for from by with about as is are was were be been it its this that these those i me my we our you your they them what which who how when where why can could should would do does did have has had will just so than then there here into over under any some more most much many very not no yes get got want need like move moving live living".split(" "),
);

export function terms(text: string): string[] {
  return [...new Set(text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/))].filter((t) => t.length > 1 && !STOP.has(t));
}

function count(hay: string, t: string): number {
  let n = 0;
  let i = hay.indexOf(t);
  while (i !== -1 && n < 20) {
    n++;
    i = hay.indexOf(t, i + t.length);
  }
  return n;
}

export type Hit = { guide: ChatGuide; score: number; excerpt: string };

/**
 * Plain keyword retrieval: scores each guide by where the query words appear (title counts most, rare words count
 * more, and guides matching more of the question win), then picks the
 * guide's best-matching sections as the excerpt. About a hundred guides makes this fast enough without a vector index.
 */
export function search(guides: ChatGuide[], query: string, limit = 5, excerptChars = 2200): Hit[] {
  const qs = terms(query);
  if (!qs.length) return [];
  // Rare words say more about what the visitor wants than words found in half the guides.
  const docs = guides.map((g) => `${g.title} ${g.description} ${g.sections.map((s) => `${s.heading} ${s.text}`).join(" ")}`.toLowerCase());
  const idf = new Map(qs.map((q) => [q, Math.log(1 + guides.length / (1 + docs.filter((d) => d.includes(q)).length))]));
  const hits: Hit[] = [];
  for (const g of guides) {
    const title = g.title.toLowerCase();
    const desc = g.description.toLowerCase();
    let score = 0;
    let matched = 0;
    const secScores = g.sections.map((s) => {
      const h = s.heading.toLowerCase();
      const t = s.text.toLowerCase();
      let sc = 0;
      for (const q of qs) sc += count(h, q) * 3 + Math.min(count(t, q), 6);
      return sc;
    });
    for (const q of qs) {
      const inTitle = count(title, q);
      const inDesc = count(desc, q);
      const inBody = g.sections.reduce((n, s) => n + Math.min(count(s.text.toLowerCase(), q), 6), 0);
      if (inTitle || inDesc || inBody) matched++;
      score += (Math.min(inTitle, 2) * 6 + Math.min(inDesc, 2) * 2 + Math.min(inBody, 10)) * idf.get(q)!;
    }
    if (!score) continue;
    const coverage = matched / qs.length;
    score *= coverage * coverage; // reward guides that match more of the question, not one word many times
    const order = secScores.map((s, i) => [s, i] as const).sort((a, b) => b[0] - a[0]);
    const picked: number[] = [];
    let len = 0;
    for (const [s, i] of order) {
      if (s === 0 && picked.length) break;
      if (len > excerptChars) break;
      picked.push(i);
      len += g.sections[i].text.length;
    }
    picked.sort((a, b) => a - b);
    const excerpt = picked
      .map((i) => `### ${g.sections[i].heading}\n${g.sections[i].text}`)
      .join("\n\n")
      .slice(0, excerptChars);
    hits.push({ guide: g, score, excerpt });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
