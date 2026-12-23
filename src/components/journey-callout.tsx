import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CLUSTERS, liveJourneys } from "@/lib/clusters";

/** On a country or city page: the step-by-step journey for moving there, with its steps and a place to start. */
export async function JourneyCallout({ country, place, className = "" }: { country: string; place: string; className?: string }) {
  const c = CLUSTERS.find((x) => x.countries?.includes(country));
  if (!c) return null;
  const j = (await liveJourneys()).find((x) => x.slug === c.slug);
  if (!j) return null;
  return (
    <aside aria-label={`${j.name}, step by step`} className={`rounded-3xl border border-orange-200/80 bg-linear-to-br from-orange-50 to-amber-50/40 p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Step-by-step journey</div>
          <div className="font-display mt-0.5 text-lg font-bold text-navy-950">Moving to {place}? Follow it in order</div>
        </div>
        <Link href={j.firstHref} className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700">
          Start with step 1 <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ol className="mt-3 flex flex-wrap gap-2">
        {j.stages.map((s, i) => (
          <li key={s.name}>
            <Link href={s.firstHref} className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm text-navy-900 ring-1 ring-orange-200 transition hover:bg-orange-100">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">{i + 1}</span>
              {s.name}
            </Link>
          </li>
        ))}
        <li>
          <Link href={`/guides/${j.slug}/`} className="inline-flex items-center gap-1 px-2 py-1.5 text-sm font-semibold text-orange-700 hover:underline">
            All {j.total} guides
          </Link>
        </li>
      </ol>
    </aside>
  );
}
