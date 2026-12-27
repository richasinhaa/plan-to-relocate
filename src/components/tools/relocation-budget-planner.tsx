"use client";

import { useCurrency } from "@/components/currency";
import { useMemo, useState } from "react";
import { EmailResults } from "./email-results";
import { Plus, Trash2 } from "lucide-react";
import { calculateRelocationBudget } from "@/lib/tools/relocation-budget";
import { formatMoney } from "@/lib/format";
import { CurrencySelect, NumberField, Stat, num } from "./fields";

type Cost = { id: string; label: string; amount: number | "" };

const DEFAULT_COSTS: Cost[] = [
  { id: "visa", label: "Visa, permits and documents", amount: "" },
  { id: "flights", label: "Flights or travel", amount: "" },
  { id: "shipping", label: "Shipping or removals", amount: "" },
  { id: "temp", label: "Temporary accommodation", amount: "" },
  { id: "setup", label: "Furniture and household setup", amount: "" },
  { id: "pets", label: "Pet relocation", amount: "" },
];

export function RelocationBudgetPlanner() {
  const { pref } = useCurrency();
  const [currency, setCurrency] = useState(() => pref ?? "GBP");
  const [costs, setCosts] = useState<Cost[]>(DEFAULT_COSTS);
  const [rent, setRent] = useState<number | "">("");
  const [deposit, setDeposit] = useState<number | "">(1);
  const [advance, setAdvance] = useState<number | "">(1);
  const [living, setLiving] = useState<number | "">("");
  const [emergency, setEmergency] = useState<number | "">(3);
  const [contingency, setContingency] = useState<number | "">(10);
  const [saved, setSaved] = useState<number | "">("");
  const [monthly, setMonthly] = useState<number | "">("");

  const r = useMemo(
    () =>
      calculateRelocationBudget({
        oneOffCosts: costs.map((c) => ({ ...c, amount: num(c.amount) })),
        monthlyRent: num(rent),
        depositMonths: num(deposit),
        rentInAdvanceMonths: num(advance),
        monthlyLivingCosts: num(living),
        emergencyFundMonths: num(emergency),
        contingencyRate: num(contingency) / 100,
        currentSavings: num(saved),
        monthlySavings: num(monthly),
      }),
    [costs, rent, deposit, advance, living, emergency, contingency, saved, monthly],
  );
  const money = (v: number) => formatMoney(v, currency);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="max-w-xs">
          <CurrencySelect value={currency} onChange={setCurrency} />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">1. One-off moving costs</legend>
          <div className="space-y-3">
            {costs.map((c) => (
              <div key={c.id} className="grid grid-cols-[1fr_8.5rem_auto] gap-2">
                <input
                  value={c.label}
                  aria-label="Cost name"
                  onChange={(e) => setCosts((cs) => cs.map((x) => (x.id === c.id ? { ...x, label: e.target.value } : x)))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder="0"
                  aria-label={`${c.label} amount`}
                  value={c.amount}
                  onChange={(e) => setCosts((cs) => cs.map((x) => (x.id === c.id ? { ...x, amount: e.target.value === "" ? "" : Number(e.target.value) } : x)))}
                  className="tabular w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                />
                <button
                  type="button"
                  aria-label={`Remove ${c.label}`}
                  onClick={() => setCosts((cs) => cs.filter((x) => x.id !== c.id))}
                  className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-100 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setCosts((cs) => [...cs, { id: `c-${Date.now()}`, label: "Other", amount: "" }])}
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:underline"
          >
            <Plus className="h-4 w-4" /> Add a cost
          </button>
          <div className="mt-4 max-w-xs">
            <NumberField label="Contingency on one-off costs" value={contingency} onChange={setContingency} suffix="%" hint="A buffer for costs you haven't thought of yet." />
          </div>
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-sm font-semibold sm:col-span-3">2. Housing at your destination</legend>
          <NumberField label="Monthly rent" value={rent} onChange={setRent} suffix={currency} />
          <NumberField label="Deposit" value={deposit} onChange={setDeposit} suffix="months" hint="Varies by country and landlord: check local rules." />
          <NumberField label="Rent paid upfront" value={advance} onChange={setAdvance} suffix="months" />
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold sm:col-span-2">3. Emergency fund</legend>
          <NumberField label="Monthly living costs (excl. rent)" value={living} onChange={setLiving} suffix={currency} />
          <NumberField label="Months of costs to keep in reserve" value={emergency} onChange={setEmergency} suffix="months" />
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold sm:col-span-2">4. Your savings</legend>
          <NumberField label="Already saved for the move" value={saved} onChange={setSaved} suffix={currency} />
          <NumberField label="You can save each month" value={monthly} onChange={setMonthly} suffix={currency} />
        </fieldset>
      </div>

      <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
        <Stat label="Total you need" value={money(r.total)} />
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
          {[
            ["One-off costs", r.oneOffSubtotal],
            ["Contingency", r.contingency],
            ["Deposit and upfront rent", r.housingUpfront],
            ["Emergency fund", r.emergencyFund],
          ].map(([k, v]) => (
            <div key={k as string} className="flex justify-between py-1">
              <span className="text-slate-600">{k}</span>
              <span className="tabular font-medium">{money(v as number)}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Still to save" value={money(r.shortfall)} tone={r.shortfall > 0 ? "bad" : "good"} />
          <Stat label="Months to save" value={r.monthsToSave === null ? "–" : String(r.monthsToSave)} />
        </div>
        {r.monthsToSave === null && r.shortfall > 0 && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Add a monthly savings amount to see how long it will take.</p>
        )}
        {r.total > 0 && (
          <EmailResults
            tool="relocation-budget-planner"
            heading={`Total you need: ${money(r.total)}`}
            rows={[
              ...costs.filter((c) => num(c.amount) > 0).map((c) => ({ label: c.label || "Other", value: money(num(c.amount)) })),
              { label: "Contingency", value: money(r.contingency) },
              { label: "Deposit and upfront rent", value: money(r.housingUpfront) },
              { label: "Emergency fund", value: money(r.emergencyFund) },
              { label: "Total you need", value: money(r.total) },
              { label: "Still to save", value: money(r.shortfall) },
              ...(r.monthsToSave === null ? [] : [{ label: "Months to save", value: String(r.monthsToSave) }]),
            ]}
          />
        )}
      </div>
    </div>
  );
}
