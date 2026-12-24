"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Calculator, CalendarPlus, Check, FileDown, Printer } from "lucide-react";
import type { PlanPhase } from "@/lib/move-plan";

const KEY = "ptr-plan-tasks";

/** A calendar file with one all-day reminder per dated task. */
function calendarFile(phases: PlanPhase[], planUrl: string) {
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = phases.flatMap((p) =>
    p.tasks
      .filter((t) => t.dueDate)
      .map((t) => {
        const d = t.dueDate!.replace(/-/g, "");
        return [
          "BEGIN:VEVENT",
          `UID:${t.id}-${d}@plantorelocate.com`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${d}`,
          `SUMMARY:${esc(`Move plan: ${t.title}`)}`,
          `DESCRIPTION:${esc(`${t.detail}\n\nYour plan: ${planUrl}`)}`,
          "END:VEVENT",
        ].join("\r\n");
      }),
  );
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PlanToRelocate//Move plan//EN", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
}

/** The plan: things to do, in order and dated, each with the guides that explain how. Ticks are kept on this device. */
export function PlanList({ phases, more, dated, pdfHref }: { phases: PlanPhase[]; more: { href: string; title: string }[]; dated: boolean; pdfHref: string }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  useEffect(() => {
    try {
      // Read once on the client: ticks live in this browser only.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]));
    } catch {}
  }, []);
  const toggle = (id: string) =>
    setDone((d) => {
      const n = new Set(d);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      try {
        localStorage.setItem(KEY, JSON.stringify([...n]));
      } catch {}
      return n;
    });
  const all = phases.flatMap((p) => p.tasks.map((t) => t.id));
  const count = all.filter((id) => done.has(id)).length;
  const pct = all.length ? Math.round((count / all.length) * 100) : 0;

  const downloadCalendar = () => {
    const blob = new Blob([calendarFile(phases, window.location.href)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-move-plan.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="z-10 mb-6 rounded-2xl sm:sticky sm:top-20 border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur print:static print:border-0 print:px-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-navy-900">
            {count} of {all.length} tasks done <span className="font-normal text-slate-500">· {pct}%</span>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <a href={pdfHref} download className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-orange-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-orange-700">
              <FileDown className="h-4 w-4" aria-hidden /> Download PDF
            </a>
            {dated && (
              <button type="button" onClick={downloadCalendar} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50">
                <CalendarPlus className="h-4 w-4" aria-hidden /> Add to calendar
              </button>
            )}
            <button type="button" onClick={() => window.print()} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50">
              <Printer className="h-4 w-4" aria-hidden /> Print<span className="max-sm:hidden"> checklist</span>
            </button>
          </div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 print:hidden">
          <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ol className="space-y-10">
        {phases.map((p, i) => (
          <li key={p.key}>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-white">{i + 1}</span>
              <div>
                <h2 className="text-xl font-bold text-navy-950 sm:text-2xl">{p.title}</h2>
                <div className="text-sm font-medium text-orange-700">{p.when}</div>
              </div>
            </div>
            <ul className="mt-4 space-y-3">
              {p.tasks.map((t) => {
                const on = done.has(t.id);
                return (
                  <li key={t.id} className={`flex break-inside-avoid items-start gap-3 rounded-2xl border bg-white p-4 transition sm:p-5 ${on ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200/80"}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`Mark "${t.title}" as done`}
                      onClick={() => toggle(t.id)}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white hover:border-navy-700"}`}
                    >
                      {on && <Check className="h-4 w-4" aria-hidden />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={`font-semibold leading-snug ${on ? "text-slate-500 line-through decoration-slate-300" : "text-navy-950"}`}>{t.title}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.due === "As soon as you can" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700"}`}>{t.due}</span>
                        {t.optional && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800">{t.optional}</span>}
                      </div>
                      {!on && <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.detail}</p>}
                      {!on && t.steps.length > 0 && (
                        <ul className="mt-3 space-y-1.5 border-l-2 border-slate-100 pl-3">
                          {t.steps.map((step, k) => {
                            const sid = `${t.id}:${k}`;
                            const sOn = done.has(sid);
                            return (
                              <li key={sid}>
                                <button type="button" role="checkbox" aria-checked={sOn} onClick={() => toggle(sid)} className="flex w-full items-start gap-2.5 text-left text-sm">
                                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-[1.5px] transition ${sOn ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"}`}>
                                    {sOn && <Check className="h-3 w-3" aria-hidden />}
                                  </span>
                                  <span className={sOn ? "text-slate-400 line-through decoration-slate-300" : "text-slate-700"}>{step}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      {!on && (t.guides.length > 0 || t.tool) && (
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm print:hidden">
                          {t.guides.map((g) => (
                            <Link key={g.href} href={g.href} title={g.title} className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline">
                              <BookOpen className="h-3.5 w-3.5" aria-hidden /> How-to guide <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                            </Link>
                          ))}
                          {t.tool && (
                            <Link href={t.tool.href} className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline">
                              <Calculator className="h-3.5 w-3.5" aria-hidden /> {t.tool.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>

      {more.length > 0 && (
        <details className="mt-10 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 print:hidden">
          <summary className="cursor-pointer font-semibold text-navy-900">Further reading for your move ({more.length} guides)</summary>
          <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {more.map((g) => (
              <li key={g.href}>
                <Link href={g.href} className="text-sm text-navy-700 hover:text-orange-700 hover:underline">
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
