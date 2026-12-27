"use client";

import { useCurrency } from "@/components/currency";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { compareCities, type Figure } from "@/lib/tools/city-compare";
import type { Rate } from "@/lib/tools/currency";
import { CATEGORY_LABELS } from "@/lib/site";
import { formatDate, formatMoney } from "@/lib/format";
import { CurrencySelect } from "./fields";
import { EmailResults } from "./email-results";
import { CityPicker, type PickerCity } from "./city-picker";

export type CityOption = { slug: string; name: string; currency: string; figures: Figure[] };

export function CityComparison({
  cities,
  upcoming = [],
  guides = [],
  rates,
  initialA,
  initialB,
}: {
  cities: CityOption[];
  upcoming?: string[];
  /** Slugs of published written comparisons, e.g. "new-york-vs-toronto". */
  guides?: string[];
  rates: Rate[];
  initialA?: string;
  initialB?: string;
}) {
  const { pref } = useCurrency();
  const router = useRouter();
  const [a, setA] = useState(initialA ?? cities[0]?.slug ?? "");
  const [b, setB] = useState(initialB ?? cities[1]?.slug ?? "");
  const ca = cities.find((c) => c.slug === a);
  const cb = cities.find((c) => c.slug === b);
  const [currency, setCurrency] = useState(() => pref ?? ca?.currency ?? "USD");

  const allRows = useMemo(() => (ca && cb ? compareCities(ca.figures, cb.figures, currency, rates) : []), [ca, cb, currency, rates]);
  const [showAll, setShowAll] = useState(false);
  const both = allRows.filter((r) => r.a !== null && r.b !== null);
  const oneSided = allRows.length - both.length;
  const rows = showAll ? allRows : both;
  const guide = guides.find((g) => g === `${a}-vs-${b}` || g === `${b}-vs-${a}`);
  const fig = (c: CityOption | undefined, key: string) => c?.figures.find((f) => f.key === key);
  const cell = (v: number | null, f: Figure | undefined) =>
    v === null ? (
      <span className="text-slate-400">n/a</span>
    ) : (
      <>
        {`${f && (f.estimate || f.currency !== currency) ? "≈ " : ""}${formatMoney(v, currency)}`}
        {f?.estimate && (
          <span className="ml-1 rounded bg-slate-100 px-1 py-0.5 align-middle text-[10px] font-medium uppercase text-slate-500" title="Approximate estimate, not an official figure">
            est.
          </span>
        )}
      </>
    );
  const anyEstimate = Boolean(ca?.figures.some((f) => f.estimate) || cb?.figures.some((f) => f.estimate));
  const rateDate = rates.reduce<string | null>((m, r) => (!m || r.asOf > m ? r.asOf : m), null);
  const missingRate = allRows.some((r) => (r.a === null && ca?.figures.some((f) => f.key === r.key)) || (r.b === null && cb?.figures.some((f) => f.key === r.key)));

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
          Meanwhile, the relocation salary calculator works with your own numbers.
        </p>
      </div>
    );
  }

  const pickable: PickerCity[] = [
    ...cities.map((c) => ({ slug: c.slug, name: c.name, ready: true })),
    ...upcoming.map((name) => ({ slug: `soon-${name}`, name, ready: false })),
  ];
  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <CityPicker label={label} value={value} cities={pickable} onChange={onChange} />
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3 sm:p-6">
        {select(a, (v) => choose("a", v), "First city")}
        {select(b, (v) => choose("b", v), "Second city")}
        <CurrencySelect value={currency} onChange={setCurrency} label="Show prices in" />
      </div>

      {ca && cb && guide && (
        <a href={`/compare/${guide}/`} className="flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-navy-900 hover:border-orange-300">
          <span>Read our in-depth {ca.name} vs {cb.name} comparison: housing, taxes, lifestyle and work</span>
          <span aria-hidden="true">→</span>
        </a>
      )}

      {ca && cb && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mist-200 bg-mist-50 px-4 py-3 text-sm">
          <p className="text-slate-700">
            <strong className="text-navy-900">{both.length} items</strong> have a price in both cities{anyEstimate ? " (some are estimates, marked \"est.\")" : ""}.
            {oneSided > 0 && ` ${oneSided} more ${oneSided === 1 ? "has" : "have"} a price in only one city so far.`}
          </p>
          {oneSided > 0 && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="font-semibold text-navy-700 underline">
              {showAll ? "Show only items in both cities" : `Show all ${allRows.length} items`}
            </button>
          )}
        </div>
      )}

      {ca && cb && (
        <ul className="tabular space-y-3 sm:hidden">
          {rows.map((r, i) => (
            <li key={r.key}>
              {(i === 0 || rows[i - 1].category !== r.category) && (
                <div className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{CATEGORY_LABELS[r.category] ?? r.category}</div>
              )}
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="font-medium text-navy-900">{r.label}</div>
                <div className="text-xs text-slate-500">{r.unit}</div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="min-w-0">
                    <dt className="truncate text-xs text-slate-500">{ca.name}</dt>
                    <dd className="font-semibold">{cell(r.a, fig(ca, r.key))}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="truncate text-xs text-slate-500">{cb.name}</dt>
                    <dd className="font-semibold">{cell(r.b, fig(cb, r.key))}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
                  <span className="text-xs text-slate-500">Difference</span>
                  <span
                    className={`font-semibold ${
                      r.diff === null ? "text-slate-400" : r.category === "SALARIES" ? "text-navy-900" : r.diff > 0 ? "text-red-700" : "text-emerald-700"
                    }`}
                  >
                    {r.diff === null ? "–" : `${r.diff > 0 ? "+" : ""}${(r.diff * 100).toFixed(0)}%`}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {ca && cb && (
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white sm:block">
          <table className="tabular w-full text-sm">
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
                  <td className="p-4 text-right">{cell(r.a, fig(ca, r.key))}</td>
                  <td className="p-4 text-right">{cell(r.b, fig(cb, r.key))}</td>
                  <td
                    className={`p-4 text-right font-semibold ${
                      r.diff === null ? "text-slate-400" : r.category === "SALARIES" ? "text-navy-900" : r.diff > 0 ? "text-red-700" : "text-emerald-700"
                    }`}
                  >
                    {r.diff === null ? "–" : `${r.diff > 0 ? "+" : ""}${(r.diff * 100).toFixed(0)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-500">
        {anyEstimate
          ? "Prices marked \"est.\" are approximate typical prices (our estimates, December 2026), shown where we don't yet have an official figure: use them as a rough guide only."
          : "Verified official figures."} Difference shows {cb?.name} compared with {ca?.name}.
        Converted amounts are approximate{rateDate ? `, using exchange rates as of ${formatDate(rateDate)}` : ""}.
        {missingRate && " Some prices can't be converted because an exchange rate is missing."} For costs, red means the second city is
        more expensive; earnings are shown without color.
      </p>

      {ca && cb && both.length > 0 && (
        <div className="max-w-md">
          <EmailResults
            tool="city-comparison"
            heading={`${ca.name} vs ${cb.name} (${currency})`}
            rows={both.slice(0, 38).map((r) => ({
              label: r.label,
              value: `${formatMoney(r.a!, currency)} vs ${formatMoney(r.b!, currency)}${r.diff === null ? "" : ` (${r.diff > 0 ? "+" : ""}${(r.diff * 100).toFixed(0)}%)`}`,
            }))}
          />
        </div>
      )}

      {ca && cb && (
        <details className="group rounded-2xl border border-slate-200 bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
            <h2 id="cmp-sources" className="text-lg font-semibold">Where these figures come from</h2>
            <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
          <p className="text-sm text-slate-600">
            Sourced figures come from an official source: a government, statistics office, regulator or transit authority. Items marked
            &quot;est.&quot; are our approximate estimates and are not listed here.
          </p>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {[ca, cb].map((c) => (
              <div key={c.slug}>
                <div className="font-semibold text-navy-900">{c.name}</div>
                <ul className="mt-2 space-y-2.5 text-sm">
                  {rows
                    .map((r) => fig(c, r.key))
                    .filter((f): f is Figure => Boolean(f) && !f!.estimate)
                    .map((f) => (
                      <li key={f.key} className="break-words">
                        <span className="font-medium">{f.label}:</span>{" "}
                        {formatMoney(f.value, f.currency)} {f.unit}.{" "}
                        {f.sourceUrl ? (
                          <a href={f.sourceUrl} target="_blank" rel="noopener" className="text-navy-700 underline">
                            {f.sourceName}
                          </a>
                        ) : (
                          f.sourceName
                        )}
                        {f.referencePeriod ? `, ${f.referencePeriod}` : ""}.
                        {f.method && <span className="block text-xs text-slate-500">{f.method}</span>}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
          </div>
        </details>
      )}
    </div>
  );
}
