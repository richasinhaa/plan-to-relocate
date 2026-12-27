import { Approx } from "@/components/currency";
import { CATEGORY_LABELS } from "@/lib/site";
import { formatDate, formatMoney } from "@/lib/format";
import { convert, type Rate } from "@/lib/tools/currency";
import type { CityFigures } from "@/lib/tools/city-options";
import type { Figure } from "@/lib/tools/city-compare";

/**
 * Like-for-like price table for a city-vs-city page: only items both cities have a verified figure for, each in its
 * own currency, plus the second city converted to the first city's currency and the difference. Every figure links
 * to its source and shows its period.
 */
export function CompareTable({ a, b, rates }: { a: CityFigures; b: CityFigures; rates: Rate[] }) {
  const mb = new Map(b.figures.map((f) => [f.key, f]));
  const rows = a.figures
    .filter((f) => mb.has(f.key))
    .map((fa) => {
      const fb = mb.get(fa.key)!;
      const bInA = convert(fb.value, fb.currency, fa.currency, rates);
      return { fa, fb, bInA, diff: bInA !== null && fa.value ? (bInA - fa.value) / fa.value : null };
    })
    .sort((x, y) => x.fa.category.localeCompare(y.fa.category) || x.fa.label.localeCompare(y.fa.label));
  if (rows.length < 4) return null;
  const rateDate = rates.reduce<string | null>((m, r) => (!m || r.asOf > m ? r.asOf : m), null);
  const src = (f: Figure) =>
    f.sourceUrl ? (
      <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-slate-300 hover:decoration-navy-700">
        {f.referencePeriod}
      </a>
    ) : (
      f.referencePeriod
    );
  return (
    <section aria-labelledby="price-table" className="mb-10">
      <h2 id="price-table" className="mb-3 text-2xl font-bold">
        Prices side by side
      </h2>
      <p className="mb-4 text-sm text-slate-600">
        {rows.length} items that both cities measure the same way, from official sources or the businesses&apos; own published prices. Each date links to its
        source. {b.name} prices are also shown in {a.currency}
        {rateDate ? ` at the exchange rate of ${formatDate(new Date(rateDate))}` : ""}.
      </p>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5">{a.name}</th>
              <th className="px-4 py-2.5">{b.name}</th>
              <th className="px-4 py-2.5">
                {b.name} in {a.currency}
              </th>
              <th className="px-4 py-2.5">Difference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ fa, fb, bInA, diff }) => (
              <tr key={fa.key} className="align-top">
                <td className="px-4 py-2.5">
                  <div className="font-medium text-navy-900">{fa.label}</div>
                  <div className="text-xs text-slate-500">
                    {CATEGORY_LABELS[fa.category] ?? fa.category} · {fa.unit}
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  {formatMoney(fa.value, fa.currency)}
                  <Approx value={fa.value} currency={fa.currency} className="block text-xs text-slate-500" />
                  <div className="text-xs text-slate-500">{src(fa)}</div>
                </td>
                <td className="px-4 py-2.5">
                  {formatMoney(fb.value, fb.currency)}
                  <Approx value={fb.value} currency={fb.currency} className="block text-xs text-slate-500" />
                  <div className="text-xs text-slate-500">{src(fb)}</div>
                </td>
                <td className="px-4 py-2.5">{bInA === null ? <span className="text-slate-400">n/a</span> : `≈ ${formatMoney(bInA, fa.currency)}`}</td>
                <td className={`px-4 py-2.5 font-medium ${diff === null ? "text-slate-400" : diff > 0 ? "text-red-700" : "text-emerald-700"}`}>
                  {diff === null ? "n/a" : `${diff > 0 ? "+" : ""}${Math.round(diff * 100)}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Difference = ({b.name} − {a.name}) ÷ {a.name}, after conversion. Red: dearer in {b.name}. Rents are official averages or medians, so neighborhoods vary.
      </p>
    </section>
  );
}
