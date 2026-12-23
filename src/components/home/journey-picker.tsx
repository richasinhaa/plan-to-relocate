"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import clsx from "clsx";
import type { Journey } from "@/lib/clusters";

/** One compact block: choose a journey, see its steps in a line, start at step 1. */
export function JourneyPicker({ journeys }: { journeys: Journey[] }) {
  const [active, setActive] = useState(journeys[0]?.slug);
  const j = journeys.find((x) => x.slug === active) ?? journeys[0];
  if (!j) return null;
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6">
      {/* Phones: one dropdown, so 16 journeys don't become a wall of buttons. */}
      <label className="relative block sm:hidden">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Your move</span>
        <select
          value={j.slug}
          onChange={(e) => setActive(e.target.value)}
          className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-3 pl-4 pr-10 text-base font-semibold text-navy-900"
        >
          {journeys.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute bottom-3.5 right-3 h-5 w-5 text-slate-500" aria-hidden />
      </label>
      <div role="tablist" aria-label="Journeys" className="hidden flex-wrap gap-2 sm:flex">
        {journeys.map((x) => (
          <button
            key={x.slug}
            type="button"
            role="tab"
            aria-selected={x.slug === j.slug}
            onClick={() => setActive(x.slug)}
            className={clsx(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
              x.slug === j.slug ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200",
            )}
          >
            {x.name}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-center">
        <ol className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:gap-0">
          {j.stages.map((st, k) => (
            <li key={st.name} className="relative min-w-0 flex-1">
              {k > 0 && <span aria-hidden className="absolute left-0 right-1/2 top-4 hidden h-0.5 -translate-y-1/2 bg-slate-200 sm:block" />}
              {k < j.stages.length - 1 && <span aria-hidden className="absolute left-1/2 right-0 top-4 hidden h-0.5 -translate-y-1/2 bg-slate-200 sm:block" />}
              <Link href={st.firstHref} className="group relative flex items-center gap-3 sm:flex-col sm:gap-1.5 sm:px-2 sm:text-center">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-600 text-sm font-bold text-white ring-4 ring-white group-hover:bg-navy-900">{k + 1}</span>
                <span className="text-sm font-medium leading-snug text-navy-900 group-hover:text-orange-700">{st.name}</span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="flex shrink-0 items-center gap-4 lg:flex-col lg:items-end lg:gap-1.5">
          <Link href={j.firstHref} className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700">
            Start with step 1 <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href={`/guides/${j.slug}/`} className="text-xs font-medium text-slate-500 hover:text-orange-700">
            See all {j.total} guides
          </Link>
        </div>
      </div>
    </div>
  );
}
