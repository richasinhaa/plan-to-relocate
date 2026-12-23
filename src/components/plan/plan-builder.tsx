"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Dropdown } from "@/components/dropdown";

type Opt = { value: string; label: string };

const months = () => {
  const now = new Date();
  return Array.from({ length: 18 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    return { value: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(d) };
  });
};

/** Four questions that turn the journeys into one personal plan. The answers go in the address, so a plan can be bookmarked. */
export function PlanBuilder({ destinations, origins, initial }: { destinations: Opt[]; origins: readonly Opt[]; initial?: { to: string; from: string; kids: boolean; work: boolean; when: string } }) {
  const router = useRouter();
  const [to, setTo] = useState(initial?.to ?? "");
  const [from, setFrom] = useState(initial?.from ?? "");
  const [when, setWhen] = useState(initial?.when ?? "");
  const [kids, setKids] = useState(initial?.kids ?? false);
  const [work, setWork] = useState(initial?.work ?? false);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!to) return setError("Choose where you're moving, or “I haven't decided yet”.");
    const q = new URLSearchParams({ to, from: from || "other", ...(kids ? { kids: "1" } : {}), ...(work ? { work: "1" } : {}), ...(when ? { when } : {}) });
    router.push(`/my-move-plan/?${q}#plan`);
  };

  const box = "flex cursor-pointer items-center gap-3 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-navy-900 has-checked:border-navy-700 has-checked:bg-mist-50";
  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="text-sm font-medium text-slate-700">
        <span id="plan-to">Where are you moving?</span>
        <Dropdown ariaLabelledBy="plan-to" value={to} onChange={(v) => (setTo(v), setError(""))} placeholder="Choose a destination" options={[...destinations, { value: "undecided", label: "I haven't decided yet" }]} />
      </div>
      <div className="text-sm font-medium text-slate-700">
        <span id="plan-from">Where are you moving from?</span>
        <Dropdown ariaLabelledBy="plan-from" value={from} onChange={setFrom} placeholder="Choose a country" options={[...origins]} />
      </div>
      <div className="text-sm font-medium text-slate-700">
        <span id="plan-when">When do you plan to move?</span>
        <Dropdown ariaLabelledBy="plan-when" value={when} onChange={setWhen} placeholder="Not sure yet" options={[{ value: "", label: "Not sure yet" }, ...months()]} />
      </div>
      <fieldset className="text-sm font-medium text-slate-700">
        <legend>Anything else?</legend>
        <div className="mt-1 grid grid-cols-1 gap-2">
          <label className={box}>
            <input type="checkbox" checked={work} onChange={(e) => setWork(e.target.checked)} className="h-5 w-5 accent-orange-600" /> I&apos;m moving for a job
          </label>
          <label className={box}>
            <input type="checkbox" checked={kids} onChange={(e) => setKids(e.target.checked)} className="h-5 w-5 accent-orange-600" /> I&apos;m moving with children
          </label>
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
      <div className="sm:col-span-2">
        <button className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3.5 font-semibold text-white transition hover:bg-orange-700">
          {initial ? "Update my plan" : "Build my plan"} <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </form>
  );
}
