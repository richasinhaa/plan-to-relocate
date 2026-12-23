import { cache } from "react";
import data from "@/content/clusters.json";
import { prisma } from "@/lib/db";
import { PILLARS } from "@/lib/site";

/** Where a step sits on a move's timeline (My move plan). */
export type Phase = "decide" | "before" | "arrive" | "settle";

export type Cluster = {
  slug: string;
  name: string;
  /** destination: moving to one country; situation: a kind of move, wherever you go. */
  kind: "destination" | "situation";
  /** Country page slugs a destination journey belongs to. */
  countries?: string[];
  h1: string;
  keyword: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  /** help: what to offer at that step (see src/lib/journey-help.ts). */
  stages: { name: string; when: Phase; articles: string[]; help?: string[] }[];
  links: { href: string; label: string }[];
};

/** A hub page needs this many published guides before it goes live (no thin hubs). */
export const MIN_ARTICLES_FOR_CLUSTER = 3;

export const CLUSTERS = (data as { clusters: Cluster[] }).clusters;
export const getCluster = (slug: string) => CLUSTERS.find((c) => c.slug === slug);
export const clusterRefs = (c: Cluster) => c.stages.flatMap((s) => s.articles);

const refWhere = (refs: string[]) => {
  const pairs = refs
    .map((r) => r.split("/"))
    .map(([p, slug]) => ({ pillar: PILLARS.find((x) => x.slug === p)?.pillar, slug }))
    .filter((x): x is { pillar: NonNullable<typeof x.pillar>; slug: string } => Boolean(x.pillar));
  return { status: "PUBLISHED" as const, OR: pairs.length ? pairs : [{ id: "-" }] };
};

/** Published refs ("pillar/slug") per cluster, in reading order. */
export const publishedClusterRefs = cache(async function publishedClusterRefs(): Promise<Map<string, string[]>> {
  const all = [...new Set(CLUSTERS.flatMap(clusterRefs))];
  const rows = await prisma.article.findMany({ where: refWhere(all), select: { slug: true, pillar: true } });
  const live = new Set(rows.map((r) => `${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`));
  return new Map(CLUSTERS.map((c) => [c.slug, clusterRefs(c).filter((r) => live.has(r))]));
});

/** Clusters with enough published guides to have a public hub page. */
export async function liveClusters() {
  const refs = await publishedClusterRefs();
  return CLUSTERS.filter((c) => (refs.get(c.slug)?.length ?? 0) >= MIN_ARTICLES_FOR_CLUSTER).map((c) => {
    const live = new Set(refs.get(c.slug));
    // Only steps with at least one published guide.
    return { ...c, count: live.size, stages: c.stages.map((s) => ({ ...s, articles: s.articles.filter((r) => live.has(r)) })).filter((s) => s.articles.length) };
  });
}

/** The published articles of one cluster, with what a hub page shows. */
export async function clusterArticles(c: Cluster) {
  const rows = await prisma.article.findMany({
    where: refWhere(clusterRefs(c)),
    select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, lastSubstantiveAt: true, publishedAt: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
  });
  const byRef = new Map(rows.map((r) => [`${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`, r]));
  return c.stages
    .map((s) => ({ name: s.name, articles: s.articles.flatMap((ref) => (byRef.has(ref) ? [{ ref, href: `/${ref}/`, ...byRef.get(ref)! }] : [])) }))
    .filter((s) => s.articles.length);
}

export type Journey = {
  slug: string;
  name: string;
  kind: Cluster["kind"];
  total: number;
  firstHref: string;
  /** Published steps only, in order, each with how many guides it holds and where it starts. */
  stages: { name: string; count: number; firstHref: string }[];
};

/** Live series as step-by-step journeys: what the homepage and menus show. */
export async function liveJourneys(): Promise<Journey[]> {
  const refs = await publishedClusterRefs();
  return CLUSTERS.flatMap((c) => {
    const live = new Set(refs.get(c.slug) ?? []);
    if (live.size < MIN_ARTICLES_FOR_CLUSTER) return [];
    const stages = c.stages
      .map((s) => ({ name: s.name, refs: s.articles.filter((r) => live.has(r)) }))
      .filter((s) => s.refs.length)
      .map((s) => ({ name: s.name, count: s.refs.length, firstHref: `/${s.refs[0]}/` }));
    return [{ slug: c.slug, name: c.name, kind: c.kind, total: live.size, firstHref: stages[0].firstHref, stages }];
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

/** Where one article ("pillar/slug") sits in each series it belongs to: published guides only. */
export async function seriesPositions(ref: string): Promise<SeriesPosition[]> {
  const mine = CLUSTERS.filter((c) => clusterRefs(c).includes(ref));
  if (!mine.length) return [];
  const refs = await publishedClusterRefs();
  return mine.flatMap((c) => {
    const list = refs.get(c.slug) ?? [];
    const i = list.indexOf(ref);
    if (i < 0 || list.length < 2) return [];
    const live = new Set(list);
    const stages = c.stages
      .map((s) => ({ name: s.name, refs: s.articles.filter((r) => live.has(r)) }))
      .filter((s) => s.refs.length);
    return [{
      slug: c.slug,
      name: c.name,
      hub: list.length >= MIN_ARTICLES_FOR_CLUSTER,
      position: i + 1,
      total: list.length,
      prev: list[i - 1],
      next: list[i + 1],
      stageIndex: stages.findIndex((s) => s.refs.includes(ref)),
      stages: stages.map((s) => ({ name: s.name, count: s.refs.length, firstHref: `/${s.refs[0]}/`, refs: s.refs })),
    }];
  });
}

