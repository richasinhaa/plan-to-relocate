"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Calculator, Check, CloudCheck, CloudUpload, FileDown } from "lucide-react";
import { SignInForm } from "@/components/account/sign-in-form";
import { saveTick, syncPlan } from "@/lib/reader-actions";
import type { PlanPhase } from "@/lib/move-plan";

const KEY = "ptr-plan-tasks";

/**
 * The plan: things to do, in order and dated, each with the guides that explain how. Ticks are kept on this device,
 * and in the reader's account when they're signed in (merged with the ticks made here, so nothing is lost).
 */
export function PlanList({ phases, more, plan }: { phases: PlanPhase[]; more: { href: string; title: string }[]; plan: string }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [account, setAccount] = useState<{ signedIn: boolean; name?: string | null } | null>(null);
  useEffect(() => {
    let local: string[] = [];
    try {
      local = JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
      // Read once on the client: ticks live in this browser until the reader signs in.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(new Set(local));
    } catch {}
    syncPlan(plan, local)
      .then((r) => {
        setAccount({ signedIn: r.signedIn, name: r.name });
        if (r.signedIn && r.done) {
          setDone(new Set(r.done));
          try {
            localStorage.setItem(KEY, JSON.stringify(r.done));
          } catch {}
        }
      })
      .catch(() => setAccount({ signedIn: false }));
  }, [plan]);
  const toggle = (id: string) =>
    setDone((d) => {
      const n = new Set(d);
      const on = !n.has(id);
      if (on) n.add(id);
      else n.delete(id);
      try {
        localStorage.setItem(KEY, JSON.stringify([...n]));
      } catch {}
      if (account?.signedIn) void saveTick(id, on);
      return n;
    });
  const all = phases.flatMap((p) => p.tasks.map((t) => t.id));
  const count = all.filter((id) => done.has(id)).length;
  const pct = all.length ? Math.round((count / all.length) * 100) : 0;

  return (
    <div>
      <p className="hidden print:block">To print your plan, download it as a PDF from the plan page.</p>
      <div className="print:hidden">
      <div className="z-10 mb-6 rounded-2xl sm:sticky sm:top-20 border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur print:static print:border-0 print:px-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-navy-900">
            {count} of {all.length} tasks done <span className="font-normal text-slate-500">· {pct}%</span>
          </div>
          <a href="#get-plan" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-orange-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-orange-700">
            <FileDown className="h-4 w-4" aria-hidden /> Download PDF
          </a>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 print:hidden">
          <div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {account && (
        account.signedIn ? (
          <p className="-mt-3 mb-6 flex items-center gap-2 text-sm text-emerald-700">
            <CloudCheck className="h-4 w-4 shrink-0" aria-hidden /> Saved to your account: open it on any device.{" "}
            <Link href="/account/" className="font-semibold underline">Your account</Link>
          </p>
        ) : (
          <details className="-mt-3 mb-6 rounded-2xl border border-slate-200 bg-white p-4">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-navy-900">
              <CloudUpload className="h-4 w-4 shrink-0 text-orange-600" aria-hidden /> Save this plan to use on your phone and laptop
              <span className="ml-auto text-xs font-normal text-slate-500">Free, no password</span>
            </summary>
            <div className="mt-3">
              <p className="mb-3 text-sm text-slate-600">We&apos;ll email you a sign-in link. Your plan and the steps you&apos;ve ticked are saved to your account.</p>
              <SignInForm next={`/my-move-plan/?${plan}#plan`} button="Save my plan" done={[...done]} />
            </div>
          </details>
        )
      )}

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
    </div>
  );
}
