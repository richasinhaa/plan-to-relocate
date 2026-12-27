"use client";

import { useCurrency } from "@/components/currency";
import type { ReactNode } from "react";
import { SUPPORTED_CURRENCIES } from "@/lib/tools/currency";
import { Dropdown } from "@/components/dropdown";

export function NumberField({
  label,
  value,
  onChange,
  suffix,
  hint,
  step = "any",
  min = 0,
}: {
  label: string;
  value: number | "";
  onChange: (v: number | "") => void;
  suffix?: string;
  hint?: ReactNode;
  step?: string;
  min?: number;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-navy-900">{label}</span>
      <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-navy-700 focus-within:ring-2 focus-within:ring-mist-200">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          className="tabular w-full rounded-xl bg-transparent px-3 py-2.5 text-base outline-none"
        />
        {suffix && <span className="pr-3 text-sm text-slate-500">{suffix}</span>}
      </div>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

/** A calculator's currency. Changing it also becomes the visitor's currency across the site. */
export function CurrencySelect({ value, onChange, label = "Currency" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const { setPref } = useCurrency();
  return (
    <div className="block">
      <span className="text-sm font-medium text-navy-900">{label}</span>
      <Dropdown ariaLabel={label} value={value} onChange={(v) => { onChange(v); setPref(v); }} options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))} />
    </div>
  );
}

export function Stat({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "good" | "bad" }) {
  const color = tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-700" : "text-navy-900";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`tabular mt-1 text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

export const num = (v: number | "") => (v === "" ? 0 : v);
