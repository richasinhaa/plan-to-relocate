import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ListOrdered } from "lucide-react";
import { prisma } from "@/lib/db";
import { seriesPositions } from "@/lib/clusters";
import { PILLARS } from "@/lib/site";

/** Where an article sits in its guide series: published siblings only. */
const seriesFor = (ref: string) => seriesPositions(ref);

async function titles(refs: string[]) {
  const pairs = refs.map((r) => r.split("/")).map(([p, slug]) => ({ pillar: PILLARS.find((x) => x.slug === p)!.pillar, slug }));
  if (!pairs.length) return new Map<string, string>();
  const rows = await prisma.article.findMany({ where: { status: "PUBLISHED", OR: pairs }, select: { slug: true, pillar: true, title: true } });
  return new Map(rows.map((r) => [`${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`, r.title]));
}

/**
 * Step tracker under the title: which series this guide belongs to, every step of the journey with the current
 * one highlighted, and previous / next guide right there, so readers can follow the series without the menu.
 */
export async function SeriesBadge({ pillar, slug }: { pillar: string; slug: string }) {
  const s = (await seriesFor(`${pillar}/${slug}`)).find((x) => x.hub);
  if (!s) return null;
  const t = await titles(s.stages.flatMap((st) => st.refs));
  const here = `${pillar}/${slug}`;
  const start = s.stages.map((_, k) => s.stages.slice(0, k).reduce((sum, st) => sum + st.refs.length, 0));
  return (
    <nav aria-label={`${s.name}: your place in the series`} className="mt-5 rounded-2xl border border-orange-200/70 bg-linear-to-br from-orange-50 to-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <Link href={`/guides/${s.slug}/`} className="inline-flex items-center gap-2 text-sm font-semibold text-orange-800 hover:underline">
          <ListOrdered className="h-4 w-4" aria-hidden /> {s.name}
        </Link>
        <span className="text-xs font-medium text-slate-600">
          Step {s.stageIndex + 1} of {s.stages.length} · guide {s.position} of {s.total}
        </span>
      </div>
      <ol className="mt-3 flex gap-1.5" aria-label="Steps">
        {s.stages.map((st, k) => {
          const state = k < s.stageIndex ? "done" : k === s.stageIndex ? "now" : "next";
          return (
            <li key={st.name} className="min-w-0 flex-1">
              <Link href={st.firstHref} aria-current={state === "now" ? "step" : undefined} className="group block" title={`Step ${k + 1}: ${st.name}`}>
                <span className={`block h-1.5 rounded-full ${state === "next" ? "bg-slate-200 group-hover:bg-slate-300" : "bg-orange-500"}`} />
                <span className={`mt-1.5 hidden items-center gap-1 truncate text-xs sm:flex ${state === "now" ? "font-semibold text-navy-900" : "text-slate-500 group-hover:text-navy-900"}`}>
                  {state === "done" ? <Check className="h-3 w-3 shrink-0 text-orange-600" aria-hidden /> : <span className="shrink-0">{k + 1}.</span>}
                  <span className="truncate">{st.name}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs font-medium text-navy-900 sm:hidden">Step {s.stageIndex + 1}: {s.stages[s.stageIndex]?.name}</p>
      <details className="group/all mt-3 rounded-xl border border-orange-200/70 bg-white/70 open:bg-white">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-navy-900 hover:text-orange-700 [&::-webkit-details-marker]:hidden">
          See all {s.total} guides in this journey
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open/all:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-4 border-t border-orange-100 px-3 pb-3 pt-3">
          {s.stages.map((st, k) => (
            <div key={st.name}>
              <div className="text-xs font-semibold uppercase tracking-wide text-orange-800">Step {k + 1}: {st.name}</div>
              <ol className="mt-1.5 space-y-0.5">
                {st.refs.map((r, j) => {
                  const n = start[k] + j + 1;
                  const current = r === here;
                  return (
                    <li key={r}>
                      {current ? (
                        <span aria-current="page" className="flex gap-2 rounded-lg bg-orange-50 px-2 py-1.5 text-sm font-semibold text-navy-900">
                          <span className="w-5 shrink-0 text-right tabular-nums text-orange-700">{n}.</span>
                          <span>{t.get(r)} <span className="font-normal text-orange-700">(you are here)</span></span>
                        </span>
                      ) : (
                        <Link href={`/${r}/`} className="flex gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-orange-700">
                          <span className="w-5 shrink-0 text-right tabular-nums text-slate-400">{n}.</span>
                          <span>{t.get(r) ?? r}</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </details>
      {(s.prev || s.next) && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {s.prev && t.get(s.prev) && (
            <Link href={`/${s.prev}/`} title={t.get(s.prev)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-navy-900 hover:border-orange-300 hover:text-orange-700">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Previous guide
            </Link>
          )}
          {s.next && t.get(s.next) && (
            <Link href={`/${s.next}/`} title={t.get(s.next)} className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-3 py-1 font-semibold text-white hover:bg-navy-700">
              Next guide <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </nav>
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
        <nav key={s.slug} aria-label={`${s.name} journey`} className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-semibold text-navy-900">
              {s.name} <span className="font-normal text-slate-500">· guide {s.position} of {s.total}</span>
            </div>
            {s.hub && (
              <Link href={`/guides/${s.slug}/`} className="text-sm font-semibold text-orange-700 hover:underline">
                See the whole journey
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
