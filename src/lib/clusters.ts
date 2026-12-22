import data from "@/content/clusters.json";
import { prisma } from "@/lib/db";
import { PILLARS } from "@/lib/site";

export type Cluster = {
  slug: string;
  name: string;
  h1: string;
  keyword: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  stages: { name: string; articles: string[] }[];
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
export async function publishedClusterRefs(): Promise<Map<string, string[]>> {
  const all = [...new Set(CLUSTERS.flatMap(clusterRefs))];
  const rows = await prisma.article.findMany({ where: refWhere(all), select: { slug: true, pillar: true } });
  const live = new Set(rows.map((r) => `${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`));
  return new Map(CLUSTERS.map((c) => [c.slug, clusterRefs(c).filter((r) => live.has(r))]));
}

/** Clusters with enough published guides to have a public hub page. */
export async function liveClusters() {
  const refs = await publishedClusterRefs();
  return CLUSTERS.filter((c) => (refs.get(c.slug)?.length ?? 0) >= MIN_ARTICLES_FOR_CLUSTER).map((c) => ({ ...c, count: refs.get(c.slug)!.length }));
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
