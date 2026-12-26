"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, BadgeCheck, Briefcase, CheckCircle2, CircleAlert, ExternalLink, Lock, Mail, Stamp, X } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Traps } from "@/components/leads";
import { formatMoney } from "@/lib/format";
import { AGES, CITIZENSHIPS, DEGREES, SITUATIONS, VISA_COUNTRIES, checkRoutes, periodText, prText, type Checked, type Route, type VisaAnswers } from "@/lib/tools/visa-finder";
import { emailVisa, saveVisa, type QuizState } from "@/lib/lead-actions";

const COUNTRY_LIST = Object.entries(VISA_COUNTRIES).map(([value, c]) => ({ value, label: c.name }));

type Partial = { [K in keyof VisaAnswers]?: string };

function Chips({ label, options, value, onChange, cols = "" }: { label: string; options: readonly { value: string; label: string; hint?: string }[]; value?: string; onChange: (v: string) => void; cols?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-navy-900">{label}</legend>
      <div className={`mt-2 grid gap-2 ${cols}`}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`rounded-2xl border px-3.5 py-2.5 text-left text-sm transition ${on ? "border-orange-400 bg-orange-50 font-semibold text-navy-950 ring-2 ring-orange-200" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}
            >
              {o.label}
              {"hint" in o && o.hint ? <span className="mt-0.5 block text-xs font-normal text-slate-500">{o.hint}</span> : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The visa route finder: pick a country and four facts about you, see which official routes could fit. */
export function VisaFinder({ initialCountry, signedIn = false }: { initialCountry?: string; signedIn?: boolean }) {
  const [a, setA] = useState<Partial>({ country: initialCountry && initialCountry in VISA_COUNTRIES ? initialCountry : undefined });
  const [state, action, pending] = useActionState<QuizState, FormData>(emailVisa, {});
  const [started] = useState(() => Date.now());
  const path = usePathname();
  const set = (k: keyof VisaAnswers) => (v: string) => setA((cur) => ({ ...cur, [k]: v }));
  const complete = Boolean(a.country && a.situation && a.degree && a.age && a.citizen);
  const answers = a as VisaAnswers;
  const checked = useMemo(() => (complete ? checkRoutes(answers) : []), [complete, answers]);
  const unlocked = Boolean(state.ok) || signedIn;
  const key = JSON.stringify(a);

  useEffect(() => {
    if (!a.country) return;
    const url = new URL(window.location.href);
    url.searchParams.set("country", a.country);
    window.history.replaceState(null, "", url);
  }, [a.country]);
  useEffect(() => {
    if (complete && signedIn) void saveVisa(key);
  }, [complete, signedIn, key]);

  const country = a.country ? VISA_COUNTRIES[a.country] : null;
  const best = checked.filter((c) => c.fit === "best");
  const also = checked.filter((c) => c.fit === "also");
  const no = checked.filter((c) => c.fit === "no");

  return (
    <div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_20px_50px_-30px_rgb(2_30_57/0.35)] sm:p-8">
        <div className="grid gap-6">
          <Chips label="1. Where do you want to work?" options={COUNTRY_LIST} value={a.country} onChange={set("country")} cols="grid-cols-2 sm:grid-cols-5" />
          <Chips label="2. What's your situation?" options={SITUATIONS} value={a.situation} onChange={set("situation")} cols="sm:grid-cols-2 lg:grid-cols-3" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Chips label="3. Your highest qualification" options={DEGREES} value={a.degree} onChange={set("degree")} cols="grid-cols-2 lg:grid-cols-1" />
            <Chips label="4. Your age" options={AGES} value={a.age} onChange={set("age")} cols="grid-cols-2 lg:grid-cols-1" />
            <Chips label="5. Your citizenship" options={CITIZENSHIPS} value={a.citizen} onChange={set("citizen")} cols="grid-cols-2" />
          </div>
        </div>
        {!complete && <p className="mt-6 text-sm text-slate-500">Answer all five to see your routes. Nothing is saved until you ask.</p>}
      </div>

      {complete && country && (
        <section className="mt-8 animate-[fadein_.35s_ease-out]" aria-labelledby="visa-results">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Your routes</div>
          <h2 id="visa-results" className="mt-1 text-3xl font-bold tracking-tight text-navy-950">
            {best.length + also.length ? `${best.length + also.length} ${best.length + also.length === 1 ? "route" : "routes"} could fit you in ${["USA", "UK", "UAE", "Netherlands"].includes(country.name) ? "the " : ""}${country.name}` : `No main route matched in ${country.name}`}
          </h2>
          {country.note && <p className="mt-2 max-w-3xl text-sm text-slate-600">{country.note}</p>}

          {best.length + also.length === 0 && (
            <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Try another situation, or check the government&apos;s own tool{country.checker ? <> at <a className="font-semibold underline" href={country.checker} target="_blank" rel="noopener noreferrer">{new URL(country.checker).hostname}</a></> : ""}: there are smaller routes we don&apos;t cover.
            </p>
          )}

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {[...best, ...also].map((c, i) => <RouteCard key={c.route.id} c={c} unlocked={unlocked} first={i === 0} />)}
          </div>

          {!unlocked && best.length + also.length > 0 && (
            <form action={action} className="relative mt-6 rounded-3xl border border-orange-200 bg-linear-to-br from-orange-50 to-white p-5 sm:p-6">
              <Traps started={started} />
              <input type="hidden" name="source" value={path} />
              <input type="hidden" name="answers" value={key} />
              <div className="flex items-center gap-2 font-semibold text-navy-900"><Mail className="h-4 w-4 text-orange-600" aria-hidden /> See the full criteria and get them by email</div>
              <p className="mt-1 text-sm text-slate-600">Minimum salary, qualifications, language level, fees, processing times, family rules and the path to permanent residence for every route above.</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input name="name" required minLength={2} maxLength={80} autoComplete="given-name" placeholder="First name" aria-label="First name" className="min-w-0 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-navy-700/15 sm:text-sm" />
                <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" aria-label="Email" className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-navy-700/15 sm:text-sm" />
                <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60">
                  {pending ? "Sending…" : "Show and email me the criteria"}
                </button>
              </div>
              <Captcha reset={state} className="mt-2" />
              {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
              <p className="mt-2 text-xs text-slate-500">You&apos;ll also get our occasional relocation newsletter. Unsubscribe any time. <Link href="/privacy-policy/" className="underline">Privacy policy</Link>.</p>
            </form>
          )}
          {state.ok && (
            <p className="mt-6 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800" role="status">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {state.emailed === false ? "The full criteria are above. The email is delayed and may take a little while." : "Done! The full criteria are above and in your inbox."}
            </p>
          )}

          {no.length > 0 && (
            <details className="group mt-8 rounded-3xl border border-slate-200 bg-white p-5">
              <summary className="cursor-pointer list-none font-semibold text-navy-900">
                Routes that probably don&apos;t fit you ({no.length}) <span className="text-sm font-normal text-slate-500 group-open:hidden">· show why</span>
              </summary>
              <ul className="mt-4 divide-y divide-slate-100">
                {no.map((c) => (
                  <li key={c.route.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div>
                      <a href={c.route.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-navy-900 hover:underline">{c.route.name}</a>
                      <p className="text-sm text-slate-500">{c.route.oneLine}</p>
                    </div>
                    <div className="flex shrink-0 items-start gap-1.5 text-sm text-slate-600 sm:max-w-[45%] sm:text-right"><X className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />{c.why.join(" · ")}</div>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="mt-6 flex flex-col gap-3 rounded-3xl bg-navy-950 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-slate-300">
              {country.checker ? <>Confirm with the official checker: <a href={country.checker} target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline">{new URL(country.checker).hostname}</a>. </> : null}
              Rules change often: always check the official page before you apply.
            </div>
            <Link href={`/guides/${country.journey}/`} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-orange-50">
              {country.journey === "moving-to-europe" ? "Moving to Europe journey" : `Moving to ${["USA", "UK"].includes(country.name) ? "the " : ""}${country.name} journey`} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

function money(r: Route) {
  const s = r.salary;
  if (!s?.amount || !s.currency) return null;
  return `${formatMoney(s.amount, s.currency)} ${periodText(s.period)}`;
}

function RouteCard({ c, unlocked, first }: { c: Checked; unlocked: boolean; first: boolean }) {
  const r = c.route;
  const facts: [string, string | null][] = [
    ["Minimum salary", money(r) ? [money(r), r.salary?.basis, r.salary?.notes].filter(Boolean).join(". ").replace(/\.\./g, ".") : r.salary?.notes ?? null],
    ["Employer", r.employer],
    ["Qualifications", r.education],
    ["Experience", r.experience],
    ["Job", r.occupation],
    ["Language", r.language],
    ["Age", r.age],
    ["Citizenship", r.nationality],
    ["Limits", r.cap],
    ["Processing", r.processing],
    ["How long it lasts", r.duration],
    ["Family", r.family],
    ["Permanent residence", r.prNote],
  ];
  const shown = facts.filter((f): f is [string, string] => Boolean(f[1]));
  return (
    <article className={`flex flex-col rounded-3xl border bg-white p-5 ${c.fit === "best" ? "border-orange-300" : "border-slate-200"} ${first ? "shadow-[0_20px_50px_-30px_rgb(234_88_12/0.6)]" : ""}`}>
      <div className={`text-xs font-bold uppercase tracking-[0.12em] ${c.fit === "best" ? "text-orange-700" : "text-slate-500"}`}>{c.fit === "best" ? "Best fit" : "Also worth a look"}</div>
      <h3 className="mt-1 text-xl font-bold text-navy-950">{r.name}</h3>
      <p className="mt-1.5 text-sm text-slate-600">{r.oneLine}</p>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-700"><Briefcase className="h-3.5 w-3.5" aria-hidden />{r.offer ? "Job offer needed" : "No job offer needed"}</span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${r.pr === "yes" ? "bg-emerald-50 text-emerald-800" : r.pr === "possible" ? "bg-sky-50 text-sky-800" : "bg-amber-50 text-amber-800"}`}><BadgeCheck className="h-3.5 w-3.5" aria-hidden />{prText(r.pr).split(":")[0]}</span>
      </div>
      {c.why.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {c.why.map((w) => <li key={w} className="flex gap-2 text-slate-700">{/^No visa/.test(w) ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />}{w}</li>)}
        </ul>
      )}
      <div className="relative mt-4">
        <dl className={`grid gap-2 text-sm ${unlocked ? "" : "pointer-events-none max-h-36 select-none overflow-hidden blur-[5px]"}`} aria-hidden={!unlocked}>
          {shown.map(([k, v]) => (
            <div key={k} className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
              <dt className="font-semibold text-navy-900">{k}</dt>
              <dd className="text-slate-600">{v}</dd>
            </div>
          ))}
          {r.fees.length > 0 && (
            <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
              <dt className="font-semibold text-navy-900">Main fees</dt>
              <dd className="text-slate-600">
                <ul className="space-y-0.5">{r.fees.map((f) => <li key={f.label}><span className="font-semibold tabular-nums text-navy-900">{formatMoney(f.amount, f.currency)}</span> {f.label}</li>)}</ul>
              </dd>
            </div>
          )}
        </dl>
        {!unlocked && <div className="absolute inset-0 flex items-center justify-center"><span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-navy-900 shadow"><Lock className="h-3.5 w-3.5" aria-hidden /> Full criteria: enter your email below</span></div>}
      </div>
      <div className="mt-auto pt-4">
        <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:underline"><Stamp className="h-4 w-4" aria-hidden /> Official page <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
      </div>
    </article>
  );
}
