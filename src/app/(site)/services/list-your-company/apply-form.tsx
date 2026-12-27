"use client";

import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Dropdown } from "@/components/dropdown";
import { Spinner } from "@/components/spinner";
import { useTrackWhen } from "@/lib/track";
import { applyToList, type ApplyState } from "./actions";

const input = "mt-1.5 block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15";

export function ApplyForm({ categories, countries }: { categories: { value: string; label: string }[]; countries: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(applyToList, {});
  const [started] = useState(() => Date.now());
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "partner_application" });

  if (state.ok) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <div className="flex items-center gap-2 text-lg font-semibold"><CheckCircle2 className="h-5 w-5" aria-hidden /> Thanks, we have your application</div>
        <p className="mt-2 text-sm">We check every company against the official register for its field before listing it, so it can take a couple of weeks. We&apos;ll email you either way.</p>
      </div>
    );
  }
  return (
    <form action={action} className="relative space-y-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
      <input type="hidden" name="t" value={started} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Leave empty<input name="website_url_confirm" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-navy-900">Company name<input name="company" required maxLength={120} className={input} /></label>
        <label className="block text-sm font-medium text-navy-900">Website<input name="site" required maxLength={300} placeholder="https://" className={input} /></label>
      </div>
      <div>
        <span id="apply-category" className="text-sm font-medium text-navy-900">What your company does</span>
        <Dropdown name="category" ariaLabelledBy="apply-category" required options={categories} placeholder="Choose one" className="mt-1.5 rounded-2xl px-4 py-3" />
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-navy-900">Countries you serve</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {countries.map((c) => (
            <label key={c.value} className="cursor-pointer">
              <input type="checkbox" name="countries" value={c.value} className="peer sr-only" />
              <span className="inline-block rounded-full border border-slate-200 px-3.5 py-2 text-sm text-slate-700 transition peer-checked:border-navy-900 peer-checked:bg-navy-900 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-navy-700/30">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-medium text-navy-900">
        Licence or registration
        <input name="registration" maxLength={300} placeholder="Number and the body that issued it" className={input} />
        <span className="mt-1 block text-xs font-normal text-slate-500">For regulated work (immigration advice, insurance, money transfer, moving), the register we can check you on.</span>
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-navy-900">Your name<input name="contactName" required maxLength={80} autoComplete="name" className={input} /></label>
        <label className="block text-sm font-medium text-navy-900">Work email<input name="email" type="email" required maxLength={200} autoComplete="email" className={input} /></label>
      </div>
      <label className="block text-sm font-medium text-navy-900">Phone <span className="font-normal text-slate-500">(optional)</span><input name="phone" maxLength={40} autoComplete="tel" className={input} /></label>
      <label className="block text-sm font-medium text-navy-900">
        Anything else we should know <span className="font-normal text-slate-500">(optional)</span>
        <textarea name="message" rows={4} maxLength={2000} placeholder="Who you help, what makes you different, whether you have an affiliate programme" className={input} />
      </label>
      <Captcha />
      {state.error && <p className="text-sm font-medium text-red-700">{state.error}</p>}
      <button disabled={pending} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy-900 px-7 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">
        {pending ? <><Spinner /><span className="sr-only">Sending</span></> : "Send application"}
      </button>
    </form>
  );
}
