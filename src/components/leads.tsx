"use client";

import { Captcha } from "@/components/captcha";
import { useTrackWhen } from "@/lib/track";
import { Spinner } from "@/components/spinner";
import { Dropdown } from "@/components/dropdown";
import Link from "next/link";
import { useActionState, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, Download, Mail, Send } from "lucide-react";
import { submitMoveHelp, subscribeUpdates, type LeadState } from "@/lib/lead-actions";
import { HOUSEHOLDS, LEAD_SERVICES, MOVE_WINDOWS, type Destination } from "@/lib/lead-options";

const input =
  "mt-1.5 block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15";

export function Traps({ started }: { started: number }) {
  return (
    <>
      <input type="hidden" name="t" value={started} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
    </>
  );
}

/** "Get help with your move" request. */
export function MoveHelpForm({ destinations, to, service, compact }: { destinations: Destination[]; to?: string; service?: string; compact?: boolean }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitMoveHelp, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "move_help", service });
  const [started] = useState(() => Date.now());
  const path = usePathname();
  if (state.ok)
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-900">
        <CheckCircle2 className="h-8 w-8" />
        <h3 className="mt-3 text-xl font-semibold">Thanks, we have your request</h3>
        <p className="mt-2">We&apos;ll reply by email, usually within five working days. If you allowed it, we&apos;ll only pass your request to providers we have checked on the official register.</p>
      </div>
    );
  const known = destinations.some((d) => d.slug === to);
  return (
    <form action={action} className="relative grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <Traps started={started} />
      <input type="hidden" name="source" value={path} />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Your name
          <input name="name" required maxLength={80} autoComplete="name" className={input} />
        </label>
        <label className="text-sm font-medium text-slate-700">Email
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Moving from
          <input name="from" maxLength={60} placeholder="Country" autoComplete="country-name" className={input} />
        </label>
        <div className="text-sm font-medium text-slate-700">
          <span id="lead-to">Moving to</span>
          <Dropdown name="to" required ariaLabelledBy="lead-to" placeholder="Choose a country" defaultValue={known ? to : ""} options={[...destinations.map((d) => ({ value: d.slug, label: d.name })), { value: "other", label: "Somewhere else" }]} />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="text-sm font-medium text-slate-700">
          <span id="lead-when">When are you moving?</span>
          <Dropdown name="when" ariaLabelledBy="lead-when" options={MOVE_WINDOWS.map((w) => ({ value: w, label: w }))} />
        </div>
        <div className="text-sm font-medium text-slate-700">
          <span id="lead-household">Who is moving?</span>
          <Dropdown name="household" ariaLabelledBy="lead-household" options={HOUSEHOLDS.map((w) => ({ value: w, label: w }))} />
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">What do you need help with?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LEAD_SERVICES.map((s) => (
            <label key={s.key} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 has-checked:border-navy-700 has-checked:bg-navy-900 has-checked:text-white">
              <input type="checkbox" name="services" value={s.key} defaultChecked={s.key === service} className="sr-only" />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      {!compact && (
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">City (optional)
            <input name="city" maxLength={60} className={input} />
          </label>
          <label className="text-sm font-medium text-slate-700">Phone (optional)
            <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={input} />
          </label>
        </div>
      )}
      <label className="text-sm font-medium text-slate-700">Anything else we should know? (optional)
        <textarea name="notes" maxLength={1500} rows={compact ? 3 : 4} className={input} placeholder="For example: visa route, budget, pets, a start date at work" />
      </label>
      <div className="grid gap-3 text-sm text-slate-700">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="share" value="1" className="mt-1 h-4 w-4 accent-orange-500" />
          <span>You may pass my request to up to three providers you have checked for this move, so they can contact me. You may receive a referral fee.</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="updates" value="1" className="mt-1 h-4 w-4 accent-orange-500" />
          <span>Email me new guides and checklists for my destination. Unsubscribe any time.</span>
        </label>
      </div>
      <Captcha reset={state} />
      {state.error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-xs text-slate-500">No obligation. We use your details to reply and, only if you tick the box, to put you in touch with providers. See our <Link href="/privacy-policy/" className="underline">privacy policy</Link>.</p>
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">
          {pending ? <Spinner /> : <Send className="h-4 w-4" aria-hidden />} {pending ? <span className="sr-only">Sending</span> : "Send my request"}
        </button>
      </div>
    </form>
  );
}

/** One-field email signup. */
export function UpdatesForm({ to, dark, stack, label = "Get our Relocation Planner and new guides by email", formId = "updates" }: { to?: string; dark?: boolean; stack?: boolean; label?: string; formId?: string }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(subscribeUpdates, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "newsletter", form: formId });
  const [started] = useState(() => Date.now());
  const path = usePathname();
  if (state.ok)
    return (
      <div className={`text-sm ${dark ? "text-emerald-300" : "text-emerald-700"}`}>
        <p className="flex items-center gap-2 font-medium"><CheckCircle2 className="h-4 w-4" /> You&apos;re on the list. Your welcome gift:</p>
        <a href={state.file} download className={`mt-2 inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold ${dark ? "bg-white text-navy-900" : "bg-navy-900 text-white"}`}>
          <Download className="h-4 w-4" /> The Relocation Planner (PDF)
        </a>
      </div>
    );
  return (
    <form action={action} className="relative">
      <Traps started={started} />
      <input type="hidden" name="source" value={path} />
      {to && <input type="hidden" name="to" value={to} />}
      <label className={`text-sm font-medium ${dark ? "text-white" : "text-slate-800"}`} htmlFor={`${formId}-${path}`}>{label}</label>
      <div className={`mt-2 flex flex-col gap-2 ${stack ? "" : "sm:flex-row"}`}>
        <input name="name" required minLength={2} maxLength={80} autoComplete="given-name" placeholder="First name" aria-label="First name"
          className={`min-w-0 rounded-full border px-4 py-2.5 text-sm outline-none focus:ring-2 ${stack ? "" : "sm:w-32"} ${dark ? "border-white/15 bg-white/5 text-white placeholder:text-slate-500 focus:ring-white/20" : "border-slate-200 bg-white text-slate-900 focus:ring-navy-700/15"}`} />
        <input id={`${formId}-${path}`} name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com"
          className={`min-w-0 flex-1 rounded-full border px-4 py-2.5 text-sm outline-none focus:ring-2 ${dark ? "border-white/15 bg-white/5 text-white placeholder:text-slate-500 focus:ring-white/20" : "border-slate-200 bg-white text-slate-900 focus:ring-navy-700/15"}`} />
        <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">
          {pending ? <Spinner /> : <Mail className="h-4 w-4" aria-hidden />} {pending ? <span className="sr-only">Adding</span> : "Sign up"}
        </button>
      </div>
      <Captcha reset={state} className="mt-2" />
      {state.error && <p role="alert" className={`mt-2 text-sm ${dark ? "text-red-300" : "text-red-700"}`}>{state.error}</p>}
      <p className={`mt-2 text-xs ${dark ? "text-slate-500" : "text-slate-500"}`}>No spam. Unsubscribe any time. <Link href="/privacy-policy/" className="underline">Privacy policy</Link>.</p>
    </form>
  );
}
