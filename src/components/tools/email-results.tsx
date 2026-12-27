"use client";

import { useActionState, useState } from "react";
import { useTrackWhen } from "@/lib/track";
import { Spinner } from "@/components/spinner";
import { usePathname } from "next/navigation";
import { CheckCircle2, Mail } from "lucide-react";
import { Captcha } from "@/components/captcha";
import { Traps } from "@/components/leads";
import { emailResults, type LeadState } from "@/lib/lead-actions";

export type ResultRow = { label: string; value: string };

/** "Email me these results" under a calculator's results. Sends the rows as shown, as plain text. */
export function EmailResults({ tool, heading, rows }: { tool: string; heading: string; rows: ResultRow[] }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(emailResults, {});
  useTrackWhen(state.ok && state, "generate_lead", { lead_type: "tool_results", tool });
  const [open, setOpen] = useState(false);
  const [started] = useState(() => Date.now());
  const path = usePathname();

  if (state.ok)
    return (
      <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
        <CheckCircle2 className="h-4 w-4" /> Sent! Check your inbox for your results and a checklist.
      </p>
    );
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-800 transition hover:bg-orange-100"
      >
        <Mail className="h-4 w-4" /> Email me these results
      </button>
    );
  return (
    <form action={action} className="relative rounded-xl border border-orange-200 bg-orange-50 p-4">
      <Traps started={started} />
      <input type="hidden" name="tool" value={tool} />
      <input type="hidden" name="source" value={path} />
      <input type="hidden" name="heading" value={heading} />
      <input type="hidden" name="rows" value={JSON.stringify(rows)} />
      <label htmlFor={`results-${tool}`} className="text-sm font-semibold text-navy-900">Send your results to</label>
      <div className="mt-2 flex gap-2">
        <input
          id={`results-${tool}`}
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500/20"
        />
        <button disabled={pending} className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60">
          {pending && <Spinner />}
          {pending ? <span className="sr-only">Sending</span> : "Send"}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" name="updates" value="1" className="mt-0.5" /> Also send me new guides and checklists (unsubscribe any time)
      </label>
      <Captcha reset={state} className="mt-2" />
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
