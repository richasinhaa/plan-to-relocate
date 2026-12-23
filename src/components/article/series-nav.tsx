import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown, ListOrdered } from "lucide-react";
import { prisma } from "@/lib/db";
import { generalJourneys, getCluster, seriesPositions, topicPosition } from "@/lib/clusters";
import { stageHelp } from "@/lib/journey-help";
import { StepHelp } from "@/components/step-help";
import { PILLARS, pillarBySlug } from "@/lib/site";
import { journeyShort } from "@/lib/journey-label";

/** Where an article sits in its guide series: published siblings only. */
const seriesFor = (ref: string) => seriesPositions(ref);

async function titles(refs: string[]) {
  const pairs = refs.map((r) => r.split("/")).map(([p, slug]) => ({ pillar: PILLARS.find((x) => x.slug === p)!.pillar, slug }));
  if (!pairs.length) return new Map<string, string>();
  const rows = await prisma.article.findMany({ where: { status: "PUBLISHED", OR: pairs }, select: { slug: true, pillar: true, title: true } });
  return new Map(rows.map((r) => [`${PILLARS.find((p) => p.pillar === r.pillar)!.slug}/${r.slug}`, r.title]));
}

/**
 * A light note under the title: the journey this guide belongs to and the step it covers, with the full list one
 * tap away. Every guide stands on its own, so this points the way without asking anyone to read in order; the
 * previous / next links live at the end of the article (SeriesNav).
 */
export async function SeriesBadge({ pillar, slug }: { pillar: string; slug: string }) {
  const ref = `${pillar}/${slug}`;
  const [all, general, topic] = await Promise.all([seriesFor(ref), generalJourneys(ref), topicPosition(ref)]);
  const s = all.find((x) => x.hub);
  const section = topic ? pillarBySlug(topic.pillar) : undefined;
  if (!s && !general && !section) return null;
  const t = s ? await titles(s.stages.flatMap((st) => st.refs)) : new Map<string, string>();
  const here = ref;
  const start = s ? s.stages.map((_, k) => s.stages.slice(0, k).reduce((sum, st) => sum + st.refs.length, 0)) : [];
  const link = "font-semibold text-navy-900 underline decoration-orange-300 underline-offset-2 hover:text-orange-700";
  return (
    <nav aria-label={s ? `Part of the ${s.name} journey` : "Where this guide belongs"} className="mt-5 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3">
      <p className="flex items-start gap-2 text-sm text-slate-600">
        <ListOrdered className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden />
        <span>
          {s ? (
            <>
              Part of the <Link href={`/guides/${s.slug}/`} className={link}>{s.name}</Link> journey
              {s.stages[s.stageIndex] ? <>, under <span className="font-medium text-navy-900">{s.stages[s.stageIndex].name}</span></> : null}.{" "}
            </>
          ) : general ? (
            <>Useful at the <span className="font-medium text-navy-900">{general.stage}</span> stage of every <Link href="/guides/" className={link}>country journey</Link>.{" "}</>
          ) : null}
          {section && topic && (
            <>
              In the <Link href={`/${topic.pillar}/#${topic.id}`} className={link}>{section.short}</Link> topic series: {topic.group}.
            </>
          )}
        </span>
      </p>
      {s && (
      <details className="group/all mt-2 rounded-xl open:border open:border-slate-200 open:bg-white">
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
      )}
    </nav>
  );
}

/** End of an article: previous / next in its journey, what helps at that stage, and more from its topic series. */
export async function SeriesNav({ pillar, slug, className = "" }: { pillar: string; slug: string; className?: string }) {
  const ref = `${pillar}/${slug}`;
  const [all, general, topic] = await Promise.all([seriesFor(ref), generalJourneys(ref), topicPosition(ref)]);
  const series = all.slice(0, 2);
  const siblings = topic?.siblings.slice(0, 5) ?? [];
  const section = topic ? pillarBySlug(topic.pillar) : undefined;
  if (!series.length && !general && !siblings.length) return null;
  const t = await titles([...series.flatMap((s) => [s.prev, s.next].filter((x): x is string => Boolean(x))), ...siblings]);
  // What helps at the stage this guide belongs to; a link already offered in an earlier box isn't repeated.
  const seen = new Set<string>();
  const helps = await Promise.all(
    series.map(async (s) => {
      const c = getCluster(s.slug);
      const name = s.stages[s.stageIndex]?.name;
      return c ? stageHelp(c, c.stages.find((x) => x.name === name)?.help) : [];
    }),
  );
  const fresh = helps.map((list) => list.filter((l) => !seen.has(l.href) && seen.add(l.href)));
  const generalHelp = general ? (await stageHelp({ countries: [] }, general.help)).filter((l) => !seen.has(l.href)) : [];
  return (
    <div className={`space-y-4 ${className}`}>
      {series.map((s, i) => (
        <nav key={s.slug} aria-label={`${s.name} journey`} className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-semibold text-navy-900">
              {s.name} <span className="font-normal text-slate-500">· {s.stages[s.stageIndex]?.name}</span>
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
          {fresh[i].length > 0 && <StepHelp links={fresh[i]} className="mt-4" />}
        </nav>
      ))}
      {general && !series.length && (
        <nav aria-label="Country journeys" className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="font-semibold text-navy-900">
            Part of every country journey <span className="font-normal text-slate-500">· {general.stage}</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">Moving to one of these? Follow its journey from deciding to settling in.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {general.journeys.map((j) => (
              <Link key={j.slug} href={`/guides/${j.slug}/`} className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-navy-900 hover:border-orange-300 hover:text-orange-700">
                {journeyShort(j.name)}
              </Link>
            ))}
          </div>
          {generalHelp.length > 0 && <StepHelp links={generalHelp} className="mt-4" />}
        </nav>
      )}
      {topic && section && siblings.length > 0 && (
        <nav aria-label={`${topic.group}: more guides`} className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-semibold text-navy-900">
              More in {topic.group} <span className="font-normal text-slate-500">· {section.short} series</span>
            </div>
            <Link href={`/${topic.pillar}/#${topic.id}`} className="text-sm font-semibold text-orange-700 hover:underline">
              See the series
            </Link>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {siblings.filter((r) => t.get(r)).map((r) => (
              <li key={r}>
                <Link href={`/${r}/`} className="text-sm font-medium leading-snug text-navy-800 hover:text-orange-700 hover:underline">{t.get(r)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
