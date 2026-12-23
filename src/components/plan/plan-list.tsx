"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Printer } from "lucide-react";
import type { HelpLink } from "@/lib/journey-help";
import { StepHelp } from "@/components/step-help";

type Phase = { key: string; title: string; when: string; items: { href: string; title: string; journey: string }[]; help: HelpLink[] };
const KEY = "ptr-plan-done";

/** The plan itself: guides by phase, each with a tick box kept on this device, and overall progress. */
export function PlanList({ phases }: { phases: Phase[] }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  useEffect(() => {
    try {
      // Read once on the client: ticks live in this browser only.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]));
    } catch {}
  }, []);
  const toggle = (href: string) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(href)) n.delete(href);
      else n.add(href);
      try {
        localStorage.setItem(KEY, JSON.stringify([...n]));
      } catch {}
      return n;
    });
  const all = phases.flatMap((p) => p.items.map((i) => i.href));
  const count = all.filter((h) => done.has(h)).length;
  const pct = all.length ? Math.round((count / all.length) * 100) : 0;

  return (
    <div>
      <div className="sticky top-20 z-10 mb-6 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur print:static">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-navy-900">
            {count} of {all.length} guides done <span className="font-normal text-slate-500">· {pct}%</span>
          </div>
          <button type="button" onClick={() => window.print()} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50 print:hidden">
            <Printer className="h-4 w-4" aria-hidden /> Print<span className="max-sm:hidden"> or save as PDF</span>
          </button>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ol className="space-y-10">
        {phases.map((p, i) => (
          <li key={p.key} className="break-inside-avoid">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-white">{i + 1}</span>
              <div>
                <h2 className="text-xl font-bold text-navy-950 sm:text-2xl">{p.title}</h2>
                <div className="text-sm font-medium text-orange-700">{p.when}</div>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {p.items.map((it) => {
                const on = done.has(it.href);
                return (
                  <li key={it.href} className={`flex items-start gap-3 rounded-2xl border bg-white p-3 transition sm:p-4 ${on ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200/80"}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`Mark "${it.title}" as done`}
                      onClick={() => toggle(it.href)}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white hover:border-navy-700"}`}
                    >
                      {on && <Check className="h-4 w-4" aria-hidden />}
                    </button>
                    <div className="min-w-0">
                      <Link href={it.href} className={`font-semibold leading-snug hover:text-orange-700 ${on ? "text-slate-500 line-through decoration-slate-300" : "text-navy-900"}`}>
                        {it.title}
                      </Link>
                      <div className="mt-0.5 text-xs text-slate-500">From the {it.journey} journey</div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {p.help.length > 0 && <StepHelp links={p.help} className="mt-4 print:hidden" />}
          </li>
        ))}
      </ol>
    </div>
  );
}
