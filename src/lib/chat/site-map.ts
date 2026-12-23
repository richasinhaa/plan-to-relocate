import { CLUSTERS, GENERAL_STAGE, liveClusters, liveTopics, TOPICS, slugify } from "@/lib/clusters";

/** How the site is organised, as Romi sees it: live journeys with their stages, topic series with their groups, and where each guide sits. */
export type ChatMap = {
  journeys: { name: string; kind: string; url: string; stages: { n: number; name: string; url: string }[] }[];
  topics: { title: string; url: string; groups: { name: string; url: string }[] }[];
  /** Guide URL → "Journey: Moving to Canada › Housing and schools; Topic series: Housing › Renting city by city". */
  tags: Map<string, string>;
};

const TTL_MS = 5 * 60 * 1000;
let cache: { at: number; map: ChatMap } | null = null;

export async function loadSiteMap(): Promise<ChatMap> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map;
  const [clusters, topics] = await Promise.all([liveClusters(), liveTopics()]);
  const journeys = clusters.map((c) => ({
    name: c.name,
    kind: c.kind,
    url: `/guides/${c.slug}/`,
    // Same numbering as the journey page's #step-N anchors: published stages only, in order.
    stages: c.stages.map((s, i) => ({ n: i + 1, name: s.name, url: `/guides/${c.slug}/#step-${i + 1}` })),
  }));
  const liveSlugs = new Set(clusters.map((c) => c.slug));
  const liveTopicSlugs = new Set(topics.map((t) => t.slug));

  const where = new Map<string, string[]>();
  const add = (ref: string, s: string) => where.set(`/${ref}/`, [...(where.get(`/${ref}/`) ?? []), s]);
  for (const c of CLUSTERS) {
    if (!liveSlugs.has(c.slug)) continue;
    for (const s of c.stages) for (const r of s.articles) add(r, `Journey: ${c.name} › ${s.name}`);
  }
  for (const [r, stage] of GENERAL_STAGE) add(r, `Every country journey › ${stage}`);
  for (const t of TOPICS) {
    if (!liveTopicSlugs.has(t.pillar)) continue;
    const title = topics.find((x) => x.slug === t.pillar)!.title;
    for (const g of t.groups) for (const r of g.articles) add(r, `Topic series: ${title} › ${g.name}`);
  }

  const map: ChatMap = {
    journeys,
    topics: topics.map((t) => ({ title: t.title, url: `/${t.slug}/`, groups: t.groups.map((g) => ({ name: g.name, url: `/${t.slug}/#${g.id || slugify(g.name)}` })) })),
    tags: new Map([...where].map(([u, list]) => [u, list.join("; ")])),
  };
  cache = { at: Date.now(), map };
  return map;
}
