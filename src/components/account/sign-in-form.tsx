"use client";

import Link from "next/link";
import { useTrackWhen } from "@/lib/track";
import { Spinner } from "@/components/spinner";
import { useActionState, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, Mail } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Traps } from "@/components/leads";
import { requestSignIn, type LeadState } from "@/lib/lead-actions";

/** Name and email for a one-time sign-in link. `next` is where the link lands after signing in. */
export function SignInForm({ next = "/account/", button = "Email me a sign-in link", compact, done }: { next?: string; button?: string; compact?: boolean; done?: string[] }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(requestSignIn, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "sign_in" });
  const [started] = useState(() => Date.now());
  const path = usePathname();
  if (state.ok)
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> Check your inbox
        </p>
        <p className="mt-1">We&apos;ve sent you a sign-in link. It works once and expires in 30 minutes. Open it on any device: your plan will be there.</p>
      </div>
    );
  const field = "min-w-0 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-navy-700/15 sm:text-sm";
  return (
    <form action={action} className="relative">
      <Traps started={started} />
      <input type="hidden" name="source" value={path} />
      <input type="hidden" name="next" value={next} />
      {done && <input type="hidden" name="done" value={JSON.stringify(done)} />}
      <div className={`flex flex-col gap-2 ${compact ? "" : "sm:flex-row"}`}>
        <input name="name" required minLength={2} maxLength={80} autoComplete="given-name" placeholder="First name" aria-label="First name" className={field} />
        <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@example.com" aria-label="Email" className={`${field} flex-1`} />
        <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60">
          {pending ? <Spinner /> : <Mail className="h-4 w-4" aria-hidden />} {pending ? <span className="sr-only">Sending</span> : button}
        </button>
      </div>
      <Captcha reset={state} className="mt-2" />
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
      <p className="mt-2 text-xs text-slate-500">
        You&apos;ll also get our occasional relocation newsletter; unsubscribe any time. <Link href="/privacy-policy/" className="underline">Privacy policy</Link>.
      </p>
    </form>
  );
}
