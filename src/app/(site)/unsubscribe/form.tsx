"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { confirmUnsubscribe, type UnsubState } from "./actions";

export function UnsubscribeForm({ e, t }: { e: string; t: string }) {
  const [state, action, pending] = useActionState<UnsubState, FormData>(confirmUnsubscribe, {});
  if (state.done)
    return (
      <p className="flex items-center gap-2 font-semibold text-emerald-700">
        <CheckCircle2 className="h-5 w-5" /> Done. You won&apos;t get any more emails from us.
      </p>
    );
  return (
    <form action={action}>
      <input type="hidden" name="e" value={e} />
      <input type="hidden" name="t" value={t} />
      <button disabled={pending} className="rounded-full bg-navy-900 px-6 py-3 font-semibold text-white hover:bg-navy-700 disabled:opacity-60">
        {pending ? <span className="sr-only">Unsubscribing</span> : "Unsubscribe"}
      </button>
      {state.error && <p role="alert" className="mt-3 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
