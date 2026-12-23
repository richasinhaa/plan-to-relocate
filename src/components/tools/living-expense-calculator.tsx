"use client";

import { useMemo, useState } from "react";
import { EmailResults } from "./email-results";
import { Plus, Trash2 } from "lucide-react";
import { calculateLivingBudget, type ExpenseLine } from "@/lib/tools/living-budget";
import { formatMoney, formatPercent } from "@/lib/format";
import { CurrencySelect, NumberField, Stat, num } from "./fields";

type Line = Omit<ExpenseLine, "amount"> & { amount: number | ""; fromData?: string };
export type Prefill = { lineId: string; amount: number; currency: string; note: string };

const DEFAULT_LINES: Line[] = [
  { id: "rent", label: "Rent", amount: "", group: "housing" },
  { id: "utilities", label: "Utilities (energy, water)", amount: "", group: "housing" },
  { id: "internet", label: "Internet and phone", amount: "", group: "essentials" },
  { id: "groceries", label: "Groceries", amount: "", group: "essentials" },
  { id: "transport", label: "Transport", amount: "", group: "essentials" },
  { id: "health", label: "Healthcare and insurance", amount: "", group: "essentials" },
  { id: "childcare", label: "Childcare", amount: "", group: "essentials" },
  { id: "leisure", label: "Eating out and leisure", amount: "", group: "lifestyle" },
  { id: "savings", label: "Savings and pension", amount: "", group: "savings" },
];

const GROUP_LABEL = { housing: "Housing", essentials: "Essentials", lifestyle: "Lifestyle", savings: "Savings" } as const;

export function LivingExpenseCalculator({ cityName, cityCurrency, prefill }: { cityName?: string; cityCurrency?: string; prefill: Prefill[] }) {
  const [currency, setCurrency] = useState(cityCurrency ?? "GBP");
  const [income, setIncome] = useState<number | "">("");
  const [lines, setLines] = useState<Line[]>(DEFAULT_LINES);

  const result = useMemo(
    () => calculateLivingBudget({ netMonthlyIncome: num(income), expenses: lines.map((l) => ({ ...l, amount: num(l.amount) })) }),
    [income, lines],
  );

  const update = (id: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const fill = () => {
    setCurrency(prefill[0]?.currency ?? currency);
    setLines((ls) =>
      ls.map((l) => {
        const p = prefill.find((x) => x.lineId === l.id);
        return p ? { ...l, amount: p.amount, fromData: p.note } : l;
      }),
    );
  };
  const money = (v: number) => formatMoney(v, currency);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <NumberField label="Monthly take-home pay" value={income} onChange={setIncome} suffix={currency} hint="After tax and deductions, as on a payslip." />
          <CurrencySelect value={currency} onChange={setCurrency} />
        </div>

        {prefill.length > 0 && (
          <div className="flex flex-col gap-3 rounded-xl bg-mist-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-navy-900">
              Start from verified {cityName} figures for {prefill.length} line{prefill.length > 1 ? "s" : ""}, then adjust to your situation.
            </p>
            <button type="button" onClick={fill} className="shrink-0 rounded-lg border border-navy-900 px-3 py-2 text-sm font-semibold hover:bg-white">
              Fill from {cityName} data
            </button>
          </div>
        )}

        <div>
          <div className="mb-2 text-sm font-semibold">Monthly costs</div>
          <div className="space-y-3">
            {lines.map((l) => (
              <div key={l.id} className="grid grid-cols-[1fr_8.5rem_auto] items-start gap-2">
                <div>
                  <input
                    value={l.label}
                    onChange={(e) => update(l.id, { label: e.target.value })}
                    aria-label="Cost name"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base"
                  />
                  {l.fromData && <div className="mt-1 text-xs text-emerald-700">{l.fromData}</div>}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={l.amount}
                  aria-label={`${l.label} amount`}
                  placeholder="0"
                  onChange={(e) => update(l.id, { amount: e.target.value === "" ? "" : Number(e.target.value), fromData: undefined })}
                  className="tabular w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base"
                />
                <button
                  type="button"
                  aria-label={`Remove ${l.label}`}
                  onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}
                  className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-100 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setLines((ls) => [...ls, { id: `custom-${Date.now()}`, label: "Other", amount: "", group: "lifestyle" }])}
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:underline"
          >
            <Plus className="h-4 w-4" /> Add a cost
          </button>
        </div>
      </div>

      <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
        <Stat label="Left each month" value={money(result.surplus)} tone={result.surplus < 0 ? "bad" : result.surplus > 0 ? "good" : "default"} />
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Total costs" value={money(result.totalExpenses)} />
          <Stat label="Housing share" value={result.housingShare === null ? "–" : formatPercent(result.housingShare)} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
          {(Object.keys(GROUP_LABEL) as (keyof typeof GROUP_LABEL)[]).map((g) => (
            <div key={g} className="flex justify-between py-1">
              <span className="text-slate-600">{GROUP_LABEL[g]}</span>
              <span className="tabular font-medium">{money(result.byGroup[g])}</span>
            </div>
          ))}
        </div>
        {result.totalExpenses > 0 && (
          <EmailResults
            tool="salary-living-expense-calculator"
            heading={`${cityName ? `${cityName}: ` : ""}${money(result.surplus)} left each month`}
            rows={[
              ...(num(income) > 0 ? [{ label: "Monthly take-home pay", value: money(num(income)) }] : []),
              ...lines.filter((l) => num(l.amount) > 0).map((l) => ({ label: l.label || "Other", value: money(num(l.amount)) })),
              { label: "Total costs", value: money(result.totalExpenses) },
              { label: "Left each month", value: money(result.surplus) },
            ]}
          />
        )}
        {result.notes.length > 0 && (
          <ul className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {result.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
