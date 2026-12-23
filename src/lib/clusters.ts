import { cache } from "react";
import data from "@/content/clusters.json";
import { prisma } from "@/lib/db";
import { PILLARS } from "@/lib/site";

/** Where a step sits on a move's timeline (My move plan). */
export type Phase = "decide" | "before" | "arrive" | "settle";

export type Stage = {
  name: string;
  when: Phase;
  /** This journey's own guides for the step, in reading order. */
  articles: string[];
  /** Guides useful at this step wherever you move (country journeys only), shown after the journey's own. */
  general?: string[];
  /** What to offer at that step (see src/lib/journey-help.ts). */
  help?: string[];
};

export type Cluster = {
  slug: string;
  name: string;
  /** destination: moving to one country; deciding: still choosing; origin: where you're leaving from. */
  kind: "destination" | "deciding" | "origin";
  /** Country page slugs a destination journey belongs to. */
  countries?: string[];
  h1: string;
  keyword: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  stages: Stage[];
  links: { href: string; label: string }[];
};

export type TopicGroup = { name: string; when: Phase; articles: string[] };
export type Topic = { pillar: string; groups: TopicGroup[] };

type Raw = {
  standardStages: { name: string; when: Phase; help: string[]; general: string[] }[];
  clusters: (Omit<Cluster, "stages"> & { stages: { name: string; when?: Phase; articles: string[]; help?: string[] }[] })[];
  topics: Topic[];
  folded: Record<string, string>;
};
const raw = data as Raw;

/** The 7 stages every country journey uses, in order. */
export const STANDARD_STAGES = raw.standardStages;

/** A journey goes live with this many of its own published guides (no thin hubs). */
export const MIN_ARTICLES_FOR_CLUSTER = 3;

export const CLUSTERS: Cluster[] = raw.clusters.map((c) =>
  c.kind === "destination"
    ? { ...c, stages: STANDARD_STAGES.map((s, i) => ({ name: s.name, when: s.when, help: s.help, general: s.general, articles: c.stages[i]?.articles ?? [] })) }
    : { ...c, stages: c.stages.map((s) => ({ ...s, when: s.when ?? "before" })) },
);
export const getCluster = (slug: string) => CLUSTERS.find((c) => c.slug === slug);
/** Old series pages and the section page each now redirects to. */
export const FOLDED: Record<string, string> = raw.folded;
export const TOPICS = raw.topics;
export const getTopic = (pillarSlug: string) => TOPICS.find((t) => t.pillar === pillarSlug);

/** A journey's own guides (what makes it a journey); general guides are extra. */
export const ownRefs = (c: Cluster) => c.stages.flatMap((s) => s.articles);
/** Every guide a journey shows, its own and the general ones, without repeats. */
export const clusterRefs = (c: Cluster) => [...new Set(c.stages.flatMap((s) => [...s.articles, ...(s.general ?? [])]))];
/** Guides useful wherever you move, by the stage they sit in. */
export const GENERAL_STAGE = new Map(STANDARD_STAGES.flatMap((s) => s.general.map((r) => [r, s.name] as const)));

export const refOf = (r: { pillar: string; slug: string }) => `${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`;

const refWhere = (refs: string[]) => {
  const pairs = refs
    .map((r) => r.split("/"))
    .map(([p, slug]) => ({ pillar: PILLARS.find((x) => x.slug === p)?.pillar, slug }))
    .filter((x): x is { pillar: NonNullable<typeof x.pillar>; slug: string } => Boolean(x.pillar));
  return { status: "PUBLISHED" as const, OR: pairs.length ? pairs : [{ id: "-" }] };
};

const ALL_REFS = [...new Set([...CLUSTERS.flatMap(clusterRefs), ...TOPICS.flatMap((t) => t.groups.flatMap((g) => g.articles))])];

/** Every published guide ("pillar/slug") the journeys and topic series mention: one query per request. */
export const publishedRefs = cache(async function publishedRefs(): Promise<Set<string>> {
  const rows = await prisma.article.findMany({ where: refWhere(ALL_REFS), select: { slug: true, pillar: true } });
  return new Set(rows.map(refOf));
});

/** Published refs ("pillar/slug") per journey, own guides only, in reading order. */
export const publishedClusterRefs = cache(async function publishedClusterRefs(): Promise<Map<string, string[]>> {
  const live = await publishedRefs();
  return new Map(CLUSTERS.map((c) => [c.slug, ownRefs(c).filter((r) => live.has(r))]));
});

const isLive = (own: number) => own >= MIN_ARTICLES_FOR_CLUSTER;

/** A journey's stages with published guides only; stages with nothing published are left out. */
function liveStages(c: Cluster, live: Set<string>) {
  return c.stages
    .map((s) => ({ ...s, articles: s.articles.filter((r) => live.has(r)), general: (s.general ?? []).filter((r) => live.has(r)) }))
    .filter((s) => s.articles.length || s.general.length);
}

/** Journeys with enough published guides to have a public page. */
export async function liveClusters() {
  const live = await publishedRefs();
  return CLUSTERS.filter((c) => isLive(ownRefs(c).filter((r) => live.has(r)).length)).map((c) => {
    const stages = liveStages(c, live);
    return { ...c, count: new Set(stages.flatMap((s) => [...s.articles, ...s.general])).size, own: stages.reduce((n, s) => n + s.articles.length, 0), stages };
  });
}

const CARD = { id: true, slug: true, pillar: true, title: true, metaDescription: true, lastSubstantiveAt: true, publishedAt: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } } as const;

/** The published guides of one journey, by stage: its own, then the general ones not already shown. */
export async function clusterArticles(c: Cluster) {
  const rows = await prisma.article.findMany({ where: refWhere(clusterRefs(c)), select: CARD });
  const byRef = new Map(rows.map((r) => [refOf(r), r]));
  const pick = (refs: string[]) => refs.flatMap((ref) => (byRef.has(ref) ? [{ ref, href: `/${ref}/`, ...byRef.get(ref)! }] : []));
  return c.stages
    .map((s) => ({ name: s.name, when: s.when, articles: pick(s.articles), general: pick(s.general ?? []) }))
    .filter((s) => s.articles.length || s.general.length);
}

/** The published guides of one topic series, by group. */
export async function topicArticles(t: Topic) {
  const rows = await prisma.article.findMany({ where: refWhere(t.groups.flatMap((g) => g.articles)), select: CARD });
  const byRef = new Map(rows.map((r) => [refOf(r), r]));
  return t.groups
    .map((g) => ({ name: g.name, id: slugify(g.name), articles: g.articles.flatMap((ref) => (byRef.has(ref) ? [{ ref, href: `/${ref}/`, ...byRef.get(ref)! }] : [])) }))
    .filter((g) => g.articles.length);
}

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type Journey = {
  slug: string;
  name: string;
  kind: Cluster["kind"];
  total: number;
  firstHref: string;
  /** Published stages only, in order, each with how many guides it holds and where it starts. */
  stages: { name: string; count: number; firstHref: string }[];
};

/** Live journeys: what the homepage and menus show. */
export async function liveJourneys(): Promise<Journey[]> {
  const live = await publishedRefs();
  return CLUSTERS.flatMap((c) => {
    if (!isLive(ownRefs(c).filter((r) => live.has(r)).length)) return [];
    const stages = liveStages(c, live).map((s) => {
      const refs = [...s.articles, ...s.general];
      return { name: s.name, count: refs.length, firstHref: `/${refs[0]}/` };
    });
    const total = new Set(liveStages(c, live).flatMap((s) => [...s.articles, ...s.general])).size;
    return [{ slug: c.slug, name: c.name, kind: c.kind, total, firstHref: stages[0].firstHref, stages }];
  });
}

export type SeriesPosition = {
  slug: string;
  name: string;
  hub: boolean;
  position: number;
  total: number;
  prev?: string;
  next?: string;
  stageIndex: number;
  stages: { name: string; count: number; firstHref: string; refs: string[] }[];
};

/** Where one article ("pillar/slug") sits in each journey that lists it as its own: published guides only. */
export async function seriesPositions(ref: string): Promise<SeriesPosition[]> {
  const mine = CLUSTERS.filter((c) => ownRefs(c).includes(ref));
  if (!mine.length) return [];
  const refs = await publishedClusterRefs();
  return mine.flatMap((c) => {
    const list = refs.get(c.slug) ?? [];
    const i = list.indexOf(ref);
    if (i < 0 || list.length < 2) return [];
    const live = new Set(list);
    const stages = c.stages.map((s) => ({ name: s.name, refs: s.articles.filter((r) => live.has(r)) })).filter((s) => s.refs.length);
    return [{
      slug: c.slug,
      name: c.name,
      hub: isLive(list.length),
      position: i + 1,
      total: list.length,
      prev: list[i - 1],
      next: list[i + 1],
      stageIndex: stages.findIndex((s) => s.refs.includes(ref)),
      stages: stages.map((s) => ({ name: s.name, count: s.refs.length, firstHref: `/${s.refs[0]}/`, refs: s.refs })),
    }];
  });
}

/** The topic series group an article sits in, with its published neighbours. */
export async function topicPosition(ref: string) {
  const live = await publishedRefs();
  for (const t of TOPICS)
    for (const g of t.groups)
      if (g.articles.includes(ref)) {
        const siblings = g.articles.filter((r) => r !== ref && live.has(r));
        return { pillar: t.pillar, group: g.name, id: slugify(g.name), siblings };
      }
  return null;
}

/** The live country journeys a general guide appears in, for its "useful wherever you move" note. */
export async function generalJourneys(ref: string) {
  const stage = GENERAL_STAGE.get(ref);
  if (!stage) return null;
  const live = await publishedRefs();
  const journeys = CLUSTERS.filter((c) => c.kind === "destination" && isLive(ownRefs(c).filter((r) => live.has(r)).length)).map((c) => ({ slug: c.slug, name: c.name }));
  return journeys.length ? { stage, journeys, help: STANDARD_STAGES.find((s) => s.name === stage)?.help } : null;
}

export type LiveTopic = { slug: string; title: string; short: string; description: string; count: number; groups: { name: string; id: string; count: number }[] };

/** Topic series with a live section page: what the homepage, menus and the explore page show. */
export const liveTopics = cache(async function liveTopics(): Promise<LiveTopic[]> {
  const [live, hubs] = await Promise.all([publishedRefs(), prisma.pillarHub.findMany({ where: { published: true }, select: { pillar: true } })]);
  const open = new Set(hubs.map((h) => h.pillar));
  return TOPICS.flatMap((t) => {
    const p = PILLARS.find((x) => x.slug === t.pillar);
    if (!p || !open.has(p.pillar)) return [];
    const groups = t.groups.map((g) => ({ name: g.name, id: slugify(g.name), count: g.articles.filter((r) => live.has(r)).length })).filter((g) => g.count);
    const count = new Set(t.groups.flatMap((g) => g.articles.filter((r) => live.has(r)))).size;
    return count ? [{ slug: p.slug, title: p.title, short: p.short, description: p.description, count, groups }] : [];
  });
});
