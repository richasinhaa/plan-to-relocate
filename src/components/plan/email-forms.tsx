"use client";

import Link from "next/link";
import { useTrackWhen } from "@/lib/track";
import { Spinner } from "@/components/spinner";
import { useActionState, useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarPlus, CheckCircle2, FileDown, Mail } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Traps } from "@/components/leads";
import { emailPlan, joinCourse, type LeadState } from "@/lib/lead-actions";

function EmailBox({ action, state, pending, hidden, label, button, done, dark, stack }: { action: (fd: FormData) => void; state: LeadState; pending: boolean; hidden: Record<string, string>; label: string; button: string; done: string; dark?: boolean; stack?: boolean }) {
  const [started] = useState(() => Date.now());
  const path = usePathname();
  if (state.ok)
    return (
      <p className={`flex items-center gap-2 text-sm font-medium ${dark ? "text-emerald-300" : "text-emerald-700"}`}>
        <CheckCircle2 className="h-4 w-4 shrink-0" /> {state.emailed === false ? "You're signed up. The email is delayed, so it may take a little while to arrive." : done}
      </p>
    );
  return (
    <form action={action} className="relative">
      <Traps started={started} />
      <input type="hidden" name="source" value={path} />
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <label className={`text-sm font-medium ${dark ? "text-white" : "text-slate-800"}`}>
        {label}
        <div className={`mt-2 flex flex-col gap-2 ${stack ? "" : "sm:flex-row"}`}>
          <input name="name" required minLength={2} maxLength={80} autoComplete="given-name" placeholder="First name" aria-label="First name" className={`min-w-0 rounded-full border px-4 py-2.5 text-base font-normal outline-none focus:ring-2 sm:text-sm ${dark ? "border-white/15 bg-white/5 text-white placeholder:text-slate-500 focus:ring-white/20" : "border-slate-300 bg-white text-slate-900 focus:ring-navy-700/15"}`} />
          <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" className={`min-w-0 flex-1 rounded-full border px-4 py-2.5 text-base font-normal outline-none focus:ring-2 sm:text-sm ${dark ? "border-white/15 bg-white/5 text-white placeholder:text-slate-500 focus:ring-white/20" : "border-slate-300 bg-white text-slate-900 focus:ring-navy-700/15"}`} />
          <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60">
            {pending ? <Spinner /> : <Mail className="h-4 w-4" aria-hidden />} {pending ? <span className="sr-only">Sending</span> : button}
          </button>
        </div>
      </label>
      <Captcha reset={state} className="mt-2" />
      {state.error && <p role="alert" className={`mt-2 text-sm ${dark ? "text-red-300" : "text-red-700"}`}>{state.error}</p>}
      <p className="mt-2 text-xs text-slate-500">
        You&apos;ll also get our occasional relocation newsletter. Unsubscribe any time. <Link href="/privacy-policy/" className="underline">Privacy policy</Link>.
      </p>
    </form>
  );
}

/** The plan's downloads: the PDF and calendar links appear once someone gives their name and email. */
export function EmailPlanForm({ plan }: { plan: string }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(emailPlan, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "move_plan" });
  if (state.ok && state.pdf)
    return (
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {state.emailed === false ? "Your plan is ready:" : "Your plan is ready, and we've emailed you a copy:"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={state.pdf} download className="inline-flex items-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700">
            <FileDown className="h-4 w-4" aria-hidden /> Download PDF
          </a>
          {state.ics && (
            <a href={state.ics} download className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50">
              <CalendarPlus className="h-4 w-4" aria-hidden /> Add to calendar
            </a>
          )}
        </div>
      </div>
    );
  return (
    <EmailBox
      action={action}
      state={state}
      pending={pending}
      hidden={{ plan }}
      label="Get your plan as a PDF, with calendar reminders for each task"
      button="Get my plan"
      done="Sent. Check your inbox for your plan."
    />
  );
}

/** Sign-up for a journey's weekly emails: one stage a week. */
export function JourneyCourseForm({ journey, name, steps, dark }: { journey: string; name: string; steps: number; dark?: boolean }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(joinCourse, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "journey_course", journey });
  return (
    <EmailBox
      action={action}
      state={state}
      pending={pending}
      hidden={{ journey }}
      dark={dark}
      label={`Get ${name} by email: one stage a week, ${steps} stages`}
      button="Send me stage 1"
      done="Stage 1 is on its way. The next stage arrives in a week."
      stack
    />
  );
}
