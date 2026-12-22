import Link from "next/link";
import { ArrowLeft, ArrowRight, ListOrdered } from "lucide-react";
import { prisma } from "@/lib/db";
import { CLUSTERS, MIN_ARTICLES_FOR_CLUSTER, clusterRefs, publishedClusterRefs } from "@/lib/clusters";
import { PILLARS } from "@/lib/site";

type Ctx = { name: string; slug: string; hub: boolean; position: number; total: number; prev?: string; next?: string };

/** Where an article sits in its guide series: published siblings only. */
async function seriesFor(ref: string): Promise<Ctx[]> {
  const mine = CLUSTERS.filter((c) => clusterRefs(c).includes(ref));
  if (!mine.length) return [];
  const live = await publishedClusterRefs();
  return mine.flatMap((c) => {
    const refs = live.get(c.slug) ?? [];
    const i = refs.indexOf(ref);
    if (i < 0 || refs.length < 2) return [];
    return [{ name: c.name, slug: c.slug, hub: refs.length >= MIN_ARTICLES_FOR_CLUSTER, position: i + 1, total: refs.length, prev: refs[i - 1], next: refs[i + 1] }];
  });
}

async function titles(refs: string[]) {
  const pairs = refs.map((r) => r.split("/")).map(([p, slug]) => ({ pillar: PILLARS.find((x) => x.slug === p)!.pillar, slug }));
  if (!pairs.length) return new Map<string, string>();
  const rows = await prisma.article.findMany({ where: { status: "PUBLISHED", OR: pairs }, select: { slug: true, pillar: true, title: true } });
  return new Map(rows.map((r) => [`${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`, r.title]));
}

/** Compact line under the title: tells readers (and crawlers) which series this guide belongs to. */
export async function SeriesBadge({ pillar, slug }: { pillar: string; slug: string }) {
  const s = (await seriesFor(`${pillar}/${slug}`)).find((x) => x.hub);
  if (!s) return null;
  return (
    <Link href={`/guides/${s.slug}/`} className="mt-4 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-sm font-medium text-orange-800 hover:bg-orange-100">
      <ListOrdered className="h-4 w-4" aria-hidden /> Part of the series: {s.name} · guide {s.position} of {s.total}
    </Link>
  );
}

/** Previous / next guide in the series, plus a link to the whole series. */
export async function SeriesNav({ pillar, slug, className = "" }: { pillar: string; slug: string; className?: string }) {
  const series = await seriesFor(`${pillar}/${slug}`);
  if (!series.length) return null;
  const t = await titles(series.flatMap((s) => [s.prev, s.next].filter((x): x is string => Boolean(x))));
  return (
    <div className={`space-y-4 ${className}`}>
      {series.map((s) => (
        <nav key={s.slug} aria-label={`${s.name} series`} className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-semibold text-navy-900">
              {s.name} <span className="font-normal text-slate-500">· guide {s.position} of {s.total}</span>
            </div>
            {s.hub && (
              <Link href={`/guides/${s.slug}/`} className="text-sm font-semibold text-orange-700 hover:underline">
                See the whole series
              </Link>
            )}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {s.prev && t.get(s.prev) ? (
              <Link href={`/${s.prev}/`} className="group rounded-2xl bg-slate-50 p-4 hover:bg-slate-100">
                <div className="flex items-center gap-1 text-xs font-semibold text-slate-500"><ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Previous</div>
                <div className="mt-1 text-sm font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{t.get(s.prev)}</div>
              </Link>
            ) : <div className="hidden sm:block" />}
            {s.next && t.get(s.next) && (
              <Link href={`/${s.next}/`} className="group rounded-2xl bg-slate-50 p-4 text-right hover:bg-slate-100">
                <div className="flex items-center justify-end gap-1 text-xs font-semibold text-slate-500">Next <ArrowRight className="h-3.5 w-3.5" aria-hidden /></div>
                <div className="mt-1 text-sm font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{t.get(s.next)}</div>
              </Link>
            )}
          </div>
        </nav>
      ))}
    </div>
  );
}
