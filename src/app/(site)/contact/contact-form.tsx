"use client";

import { Captcha } from "@/components/captcha";
import { Dropdown } from "@/components/dropdown";
import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { sendContactMessage, type ContactState } from "./actions";

const TOPICS = ["General", "Correction", "Privacy request", "Editorial", "Advertising", "Listing request"];
const input =
  "mt-1.5 block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15";

export function ContactForm({ topic, page }: { topic?: string; page?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, {});
  const [started] = useState(() => Date.now());
  if (state.ok)
    return (
      <div role="status" className="self-start rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-emerald-900">
        <CheckCircle2 className="h-8 w-8" />
        <h2 className="mt-3 text-xl font-semibold">Thank you, your message is on its way</h2>
        <p className="mt-2">We read every message and aim to reply within five working days.</p>
      </div>
    );
  return (
    <form action={action} className="relative grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <input type="hidden" name="t" value={started} />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Your name
          <input name="name" required maxLength={120} autoComplete="name" className={input} />
        </label>
        <label className="text-sm font-medium text-slate-700">Email (so we can reply)
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="text-sm font-medium text-slate-700">
          <span id="contact-topic">What is it about?</span>
          <Dropdown name="topic" ariaLabelledBy="contact-topic" defaultValue={TOPICS.includes(topic ?? "") ? topic : "General"} options={TOPICS.map((t) => ({ value: t, label: t }))} />
        </div>
        <label className="text-sm font-medium text-slate-700">Page link (optional)
          <input name="pageUrl" type="text" defaultValue={page ?? ""} maxLength={500} placeholder="https://plantorelocate.com/…" className={input} />
        </label>
      </div>
      <label className="text-sm font-medium text-slate-700">Message
        <textarea name="message" required minLength={10} maxLength={5000} rows={7} className={input} />
      </label>
      <Captcha reset={state} />
      {state.error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-slate-500">We use your details only to reply. See our <Link href="/privacy-policy/" className="underline">privacy policy</Link>.</p>
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60">
          <Send className="h-4 w-4" /> {pending ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}
