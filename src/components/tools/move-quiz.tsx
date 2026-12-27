"use client";

import Link from "next/link";
import { useTrackWhen } from "@/lib/track";
import { Spinner } from "@/components/spinner";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, CircleAlert, Lock, Mail, RotateCcw, Sparkles } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Traps } from "@/components/leads";
import { QUESTIONS, type Answers } from "@/lib/tools/quiz-questions";
import { rankCountries, type Ranked } from "@/lib/tools/quiz";
import { emailQuiz, saveQuiz, type QuizState } from "@/lib/lead-actions";

const KEY = "ptr-quiz";

/** The quiz: one question at a time, then a ranked shortlist. The full report (all ten countries) is sent by email. */
export function MoveQuiz({ signedIn = false, saved }: { signedIn?: boolean; saved?: Answers | null }) {
  const [answers, setAnswers] = useState<Answers>(saved ?? {});
  const [step, setStep] = useState(saved ? QUESTIONS.length : 0);
  const [state, action, pending] = useActionState<QuizState, FormData>(emailQuiz, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "quiz" });
  const [started] = useState(() => Date.now());
  const path = usePathname();

  useEffect(() => {
    if (saved) return;
    try {
      const a = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { answers: Answers; step: number } | null;
      // Restore an unfinished quiz after a reload, once, on the client.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (a?.answers) { setAnswers(a.answers); setStep(a.step); }
    } catch {}
  }, [saved]);
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ answers, step })); } catch {}
  }, [answers, step]);

  const done = step >= QUESTIONS.length;
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    // Keep the question (or the results) in view as the reader moves through, mainly for phones.
    if (first.current) { first.current = false; return; }
    const el = top.current;
    const y = el?.getBoundingClientRect().top ?? 0;
    if (el && (y < 80 || y > window.innerHeight * 0.3 || step >= QUESTIONS.length)) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);
  const ranked = useMemo(() => (done ? rankCountries(answers) : []), [done, answers]);
  const unlocked = Boolean(state.ok) || signedIn;
  useEffect(() => {
    // Signed-in readers keep their latest result in their account.
    if (done && signedIn && !saved) void saveQuiz(JSON.stringify(answers));
  }, [done, signedIn, saved, answers]);
  useTrackWhen(done && JSON.stringify(answers), "quiz_complete", { top_country: ranked[0]?.slug });

  if (done) return <div ref={top} className="scroll-mt-24"><Results ranked={ranked} unlocked={unlocked} restart={() => { setAnswers({}); setStep(0); }} back={() => setStep(QUESTIONS.length - 1)}>
    {!unlocked && (
      <form action={action} className="relative mt-6 rounded-3xl border border-orange-200 bg-linear-to-br from-orange-50 to-white p-5 sm:p-6">
        <Traps started={started} />
        <input type="hidden" name="source" value={path} />
        <input type="hidden" name="answers" value={JSON.stringify(answers)} />
        <div className="flex items-center gap-2 font-semibold text-navy-900"><Mail className="h-4 w-4 text-orange-600" aria-hidden /> Get your full report by email</div>
        <p className="mt-1 text-sm text-slate-600">All ten countries ranked, with the figures behind every score, the visa routes to look at first, and the journey guide for each.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input name="name" required minLength={2} maxLength={80} autoComplete="given-name" placeholder="First name" aria-label="First name" className="min-w-0 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-navy-700/15 sm:text-sm" />
          <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" aria-label="Email" className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-navy-700/15 sm:text-sm" />
          <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
            {pending && <Spinner />}
            {pending ? <span className="sr-only">Sending</span> : "Send my full report"}
          </button>
        </div>
        <Captcha reset={state} className="mt-2" />
        {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
        <p className="mt-2 text-xs text-slate-500">You&apos;ll also get a few emails with next steps for your move, and our occasional newsletter. Unsubscribe any time. <Link href="/privacy-policy/" className="underline">Privacy policy</Link>.</p>
      </form>
    )}
    {state.ok && (
      <p className="mt-6 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800" role="status">
        <CheckCircle2 className="h-4 w-4 shrink-0" /> {state.emailed === false ? "Your full report is below. The email is delayed and may take a little while." : "Sent! Your full report is below and in your inbox."}
      </p>
    )}
  </Results></div>;

  const q = QUESTIONS[step];
  const value = answers[q.id];
  const picked = (v: string) => (q.multi ? ((value as string[] | undefined) ?? []).includes(v) : value === v);
  const choose = (v: string) => {
    if (q.multi) {
      const cur = (value as string[] | undefined) ?? [];
      const next = cur.includes(v) ? cur.filter((x) => x !== v) : cur.length < q.multi ? [...cur, v] : cur;
      setAnswers({ ...answers, [q.id]: next });
      return;
    }
    setAnswers({ ...answers, [q.id]: v });
    window.setTimeout(() => setStep((s) => Math.min(s + 1, QUESTIONS.length)), 180);
  };
  const canNext = q.multi ? ((value as string[] | undefined)?.length ?? 0) > 0 : Boolean(value);

  return (
    <div ref={top} className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_20px_50px_-30px_rgb(2_30_57/0.35)] sm:p-8">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-navy-900">Question {step + 1} of {QUESTIONS.length}</span>
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 text-slate-600 hover:text-navy-900">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back
          </button>
        )}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-orange-500 transition-all duration-300" style={{ width: `${(step / QUESTIONS.length) * 100}%` }} />
      </div>
      <fieldset key={q.id} className="mt-6 animate-[fadein_.25s_ease-out]">
        <legend className="text-2xl font-bold tracking-tight text-navy-950 sm:text-3xl">{q.title}</legend>
        {q.help && <p className="mt-1 text-slate-600">{q.help}</p>}
        <div className={`mt-5 grid gap-2.5 ${q.options.length > 5 ? "sm:grid-cols-2" : ""}`}>
          {q.options.map((o) => {
            const on = picked(o.value);
            return (
              <button
                key={o.value}
                type="button"
                role={q.multi ? "checkbox" : "radio"}
                aria-checked={on}
                onClick={() => choose(o.value)}
                className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${on ? "border-orange-500 bg-orange-50 ring-2 ring-orange-500/20" : "border-slate-200 hover:border-navy-300 hover:bg-slate-50"}`}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${q.multi ? "rounded-md" : "rounded-full"} border ${on ? "border-orange-500 bg-orange-500 text-white" : "border-slate-300"}`}>
                  {on && <Check className="h-3.5 w-3.5" aria-hidden />}
                </span>
                <span>
                  <span className="block font-semibold text-navy-900">{o.label}</span>
                  {o.hint && <span className="block text-sm text-slate-500">{o.hint}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
      {(q.multi || (value && step < QUESTIONS.length - 1)) && (
        <button
          type="button"
          disabled={!canNext}
          onClick={() => setStep(step + 1)}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-40 sm:w-auto"
        >
          {step === QUESTIONS.length - 1 ? <>See my shortlist <Sparkles className="h-4 w-4" aria-hidden /></> : <>Next <ArrowRight className="h-4 w-4" aria-hidden /></>}
        </button>
      )}
    </div>
  );
}

function Bar({ score }: { score: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full bg-linear-to-r from-orange-500 to-amber-400" style={{ width: `${score}%` }} />
    </div>
  );
}

function Results({ ranked, unlocked, restart, back, children }: { ranked: Ranked[]; unlocked: boolean; restart: () => void; back: () => void; children: React.ReactNode }) {
  const top = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Your shortlist</div>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-navy-950">Countries that fit you best</h2>
        </div>
        <div className="flex gap-3 text-sm">
          <button type="button" onClick={back} className="inline-flex items-center gap-1 text-slate-600 hover:text-navy-900"><ArrowLeft className="h-4 w-4" aria-hidden /> Change answers</button>
          <button type="button" onClick={restart} className="inline-flex items-center gap-1 text-slate-600 hover:text-navy-900"><RotateCcw className="h-4 w-4" aria-hidden /> Start again</button>
        </div>
      </div>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {top.map((c, i) => (
          <li key={c.slug} className={`relative flex flex-col rounded-3xl border bg-white p-5 ${i === 0 ? "border-orange-300 shadow-[0_20px_50px_-30px_rgb(234_88_12/0.6)]" : "border-slate-200"}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-slate-500">#{i + 1}</div>
                <h3 className="text-xl font-bold text-navy-950">{c.name}</h3>
              </div>
              <div className="text-right"><div className="text-2xl font-bold tabular-nums text-orange-600">{c.score}%</div><div className="text-xs text-slate-500">match</div></div>
            </div>
            <div className="mt-3"><Bar score={c.score} /></div>
            <ul className="mt-4 space-y-2 text-sm">
              {c.good.slice(0, unlocked ? 6 : 3).map((g) => (
                <li key={g} className="flex gap-2 text-slate-700"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />{g}</li>
              ))}
              {c.watch.slice(0, unlocked ? 4 : 1).map((w) => (
                <li key={w} className="flex gap-2 text-slate-700"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />{w}</li>
              ))}
            </ul>
            <div className="mt-auto pt-5">
              <Link href={c.href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:underline">{c.cta} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          </li>
        ))}
      </ol>
      {children}
      <section className="mt-8" aria-labelledby="quiz-rest">
        <h3 id="quiz-rest" className="text-lg font-bold text-navy-950">The other {rest.length} countries</h3>
        <ol className={`mt-3 grid gap-2 sm:grid-cols-2 ${unlocked ? "" : "pointer-events-none select-none blur-[5px]"}`} aria-hidden={!unlocked}>
          {rest.map((c, i) => (
            <li key={c.slug} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-navy-900">{i + 4}. {c.name}</span>
                <span className="text-sm font-semibold tabular-nums text-slate-600">{c.score}%</span>
              </div>
              <div className="mt-2"><Bar score={c.score} /></div>
              {unlocked && (
                <ul className="mt-3 space-y-1 text-sm text-slate-600">
                  {c.good.slice(0, 2).map((g) => <li key={g} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />{g}</li>)}
                  {c.watch.slice(0, 2).map((w) => <li key={w} className="flex gap-2"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />{w}</li>)}
                  <li><Link href={c.href} className="font-semibold text-orange-700 hover:underline">{c.cta} →</Link></li>
                </ul>
              )}
            </li>
          ))}
        </ol>
        {!unlocked && <p className="mt-3 flex items-center gap-2 text-sm text-slate-600"><Lock className="h-4 w-4" aria-hidden /> Enter your name and email above to see every country and why it scored as it did.</p>}
      </section>
    </div>
  );
}
