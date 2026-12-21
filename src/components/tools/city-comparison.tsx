"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { compareCities, type Figure } from "@/lib/tools/city-compare";
import type { Rate } from "@/lib/tools/currency";
import { CATEGORY_LABELS } from "@/lib/site";
import { formatDate, formatMoney } from "@/lib/format";
import { CurrencySelect } from "./fields";

export type CityOption = { slug: string; name: string; currency: string; figures: Figure[] };

export function CityComparison({ cities, rates, initialA, initialB }: { cities: CityOption[]; rates: Rate[]; initialA?: string; initialB?: string }) {
  const router = useRouter();
  const [a, setA] = useState(initialA ?? cities[0]?.slug ?? "");
  const [b, setB] = useState(initialB ?? cities[1]?.slug ?? "");
  const ca = cities.find((c) => c.slug === a);
  const cb = cities.find((c) => c.slug === b);
  const [currency, setCurrency] = useState(ca?.currency ?? "USD");

  const rows = useMemo(() => (ca && cb ? compareCities(ca.figures, cb.figures, currency, rates) : []), [ca, cb, currency, rates]);
  const rateDate = rates.reduce<string | null>((m, r) => (!m || r.asOf > m ? r.asOf : m), null);
  const missingRate = rows.some((r) => (r.a === null && ca?.figures.some((f) => f.key === r.key)) || (r.b === null && cb?.figures.some((f) => f.key === r.key)));

  const choose = (which: "a" | "b", slug: string) => {
    const next = { a, b, [which]: slug };
    if (which === "a") setA(slug);
    else setB(slug);
    router.replace(`/tools/city-comparison/?a=${next.a}&b=${next.b}`, { scroll: false });
  };

  if (cities.length < 2) {
    return (
      <div className="rounded-2xl border border-mist-200 bg-mist-50 p-6">
        <div className="font-semibold">Comparison data is on its way</div>
        <p className="mt-1 text-sm text-slate-700">
          This tool compares cities using our verified, sourced figures only. It will open as soon as at least two cities have verified data.
          Meanwhile, the Salary &amp; Living-Expense Calculator works with your own numbers.
        </p>
      </div>
    );
  }

  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base">
        {cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3 sm:p-6">
        {select(a, (v) => choose("a", v), "First city")}
        {select(b, (v) => choose("b", v), "Second city")}
        <CurrencySelect value={currency} onChange={setCurrency} label="Show prices in" />
      </div>

      {ca && cb && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="tabular w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="p-4 font-semibold">Item</th>
                <th className="p-4 text-right font-semibold">{ca.name}</th>
                <th className="p-4 text-right font-semibold">{cb.name}</th>
                <th className="p-4 text-right font-semibold">Difference</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key} className="border-b border-slate-100 last:border-0">
                  <td className="p-4">
                    {(i === 0 || rows[i - 1].category !== r.category) && (
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{CATEGORY_LABELS[r.category] ?? r.category}</div>
                    )}
                    <div className="font-medium text-navy-900">{r.label}</div>
                    <div className="text-xs text-slate-500">{r.unit}</div>
                  </td>
                  <td className="p-4 text-right">{r.a === null ? <span className="text-slate-400">n/a</span> : `≈ ${formatMoney(r.a, currency)}`}</td>
                  <td className="p-4 text-right">{r.b === null ? <span className="text-slate-400">n/a</span> : `≈ ${formatMoney(r.b, currency)}`}</td>
                  <td className={`p-4 text-right font-semibold ${r.diff === null ? "text-slate-400" : r.diff > 0 ? "text-red-700" : "text-emerald-700"}`}>
                    {r.diff === null ? "–" : `${r.diff > 0 ? "+" : ""}${(r.diff * 100).toFixed(0)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-500">
        Verified figures only; &quot;n/a&quot; means we don&apos;t have a verified figure yet. Difference shows {cb?.name} compared with {ca?.name}.
        Converted amounts are approximate{rateDate ? `, using exchange rates as of ${formatDate(rateDate)}` : ""}.
        {missingRate && " Some prices can't be converted because an exchange rate is missing."}
      </p>
    </div>
  );
}
