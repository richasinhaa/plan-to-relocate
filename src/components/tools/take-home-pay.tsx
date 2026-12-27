"use client";

import { Approx, useCurrency } from "@/components/currency";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe2, Info } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { formatMoney } from "@/lib/format";
import { convert, type Rate } from "@/lib/tools/currency";
import { COUNTRIES, takeHome } from "@/lib/tools/take-home";
import { EmailResults } from "./email-results";
import { NumberField, num } from "./fields";

const COLORS = ["bg-orange-500", "bg-sky-500", "bg-violet-500", "bg-rose-500", "bg-amber-300", "bg-teal-500", "bg-indigo-500", "bg-lime-500"];

function Toggle<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-0.5 text-sm">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={`rounded-full px-3 py-1.5 font-medium transition ${value === o.value ? "bg-white text-navy-900 shadow-sm" : "text-slate-600"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The same salary in every country, converted at the stored exchange rates, using each country's first region. */
function acrossCountries(gross: number, cur: string, rates: Rate[]) {
  if (!(gross > 0)) return [];
  return COUNTRIES.map((x) => {
    const local = convert(gross, cur, x.currency, rates);
    const t = local === null ? null : takeHome(x.slug, local);
    const back = t ? convert(t.net, x.currency, cur, rates) : null;
    return { slug: x.slug, name: x.name, net: back };
  })
    .filter((x): x is { slug: string; name: string; net: number } => x.net !== null)
    .sort((a, b) => b.net - a.net);
}

export function TakeHomePay({ initialCountry = "united-states", rates }: { initialCountry?: string; rates: Rate[] }) {
  const { pref } = useCurrency();
  const router = useRouter();
  const [slug, setSlug] = useState(initialCountry);
  const c = COUNTRIES.find((x) => x.slug === slug) ?? COUNTRIES[0];
  const [region, setRegion] = useState(c.regions?.[0].value ?? "");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [salary, setSalary] = useState<number | "">("");
  const [period, setPeriod] = useState<"year" | "month">("year");
  const money = (v: number, cur = c.currency) => formatMoney(v, cur);

  const choose = (s: string) => {
    const n = COUNTRIES.find((x) => x.slug === s)!;
    setSlug(s);
    setRegion(n.regions?.[0].value ?? "");
    setExtra({});
    router.replace(`?country=${s}`, { scroll: false });
  };

  const gross = num(salary) * (period === "month" ? 12 : 1);
  const r = useMemo(() => takeHome(slug, gross, region, extra), [slug, gross, region, extra]);

  const across = acrossCountries(gross, c.currency, rates);
  // The comparison is shown in the visitor's chosen currency when they have one.
  const show = pref ?? c.currency;

  const per = c.payments && c.payments !== 12 ? c.payments : 12;
  const rows = r
    ? [
        { label: "Country", value: `${c.name}${c.regions ? `, ${c.regions.find((x) => x.value === region)?.label}` : ""}` },
        { label: "Salary before tax", value: `${money(r.gross)} a year` },
        ...r.lines.map((l) => ({ label: l.label, value: money(l.amount) })),
        { label: "Take-home pay", value: `${money(r.net)} a year, ${money(r.net / 12)} a month` },
        { label: "Share of salary deducted", value: `${(r.effective * 100).toFixed(1)}%` },
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-5 self-start rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div>
          <span className="text-sm font-medium text-navy-900">Country you&apos;ll work in</span>
          <Dropdown ariaLabel="Country you'll work in" value={slug} onChange={choose} options={COUNTRIES.map((x) => ({ value: x.slug, label: x.name }))} className="mt-1 rounded-xl px-3 py-2.5" />
        </div>
        {c.regions && (
          <div>
            <span className="text-sm font-medium text-navy-900">{c.regionLabel}</span>
            <Dropdown ariaLabel={c.regionLabel} value={region} onChange={setRegion} options={c.regions} className="mt-1 rounded-xl px-3 py-2.5" />
          </div>
        )}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-navy-900">Salary before tax</span>
            <Toggle label="Salary period" value={period} onChange={setPeriod} options={[{ value: "year", label: "Yearly" }, { value: "month", label: "Monthly" }]} />
          </div>
          <div className="mt-2">
            <NumberField label="" value={salary} onChange={setSalary} suffix={c.currency} hint={per !== 12 && period === "month" ? "Enter the monthly amount: we count 12 months here." : undefined} />
          </div>
        </div>
        {c.extras?.map((e) => (
          <div key={e.id}>
            <span className="text-sm font-medium text-navy-900">{e.label}</span>
            <Dropdown ariaLabel={e.label} value={extra[e.id] ?? e.default} onChange={(v) => setExtra((x) => ({ ...x, [e.id]: v }))} options={e.options} className="mt-1 rounded-xl px-3 py-2.5" />
            {e.hint && <span className="mt-1 block text-xs text-slate-500">{e.hint}</span>}
          </div>
        ))}
        <p className="text-xs text-slate-500">Tax year {c.year}. Single, no dependants, one employer.</p>
      </div>

      <div className="space-y-4">
        {!r ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-slate-500">Enter a salary to see your take-home pay.</div>
        ) : (
          <>
            <div className="overflow-hidden rounded-3xl bg-navy-950 p-6 text-white">
              <div className="text-sm text-slate-300">Your take-home pay</div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{money(r.net / 12)}</span>
                <span className="text-slate-300">a month</span>
                <Approx value={r.net / 12} currency={c.currency} className="text-sm text-slate-300" />
              </div>
              <div className="mt-1 text-slate-300">
                {money(r.net)} a year{per !== 12 ? ` · ${money(r.net / per)} in each of ${per} payments` : ""}
              </div>
              <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <div className="bg-emerald-400" style={{ width: `${(r.net / r.gross) * 100}%` }} />
                {r.lines.map((l, i) => l.amount > 0 && <div key={l.label} className={COLORS[i % COLORS.length]} style={{ width: `${(l.amount / r.gross) * 100}%` }} />)}
              </div>
              <div className="mt-2 flex justify-between text-xs text-slate-300">
                <span>You keep {((r.net / r.gross) * 100).toFixed(0)}%</span>
                <span>Deductions {(r.effective * 100).toFixed(1)}%</span>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-b border-slate-100">
                    <td className="py-2.5 font-medium text-navy-900">Salary before tax</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{money(r.gross)}</td>
                  </tr>
                  {r.lines.map((l, i) => (
                    <tr key={l.label} className="border-b border-slate-100 align-top">
                      <td className="py-2.5">
                        <span className="flex items-center gap-2 text-navy-900">
                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${COLORS[i % COLORS.length]}`} aria-hidden />
                          {l.label}
                        </span>
                        {l.note && <span className="ml-[18px] block text-xs text-slate-500">{l.note}</span>}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums text-slate-700">−{money(l.amount)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="pt-3 font-bold text-navy-950">Take-home a year</td>
                    <td className="pt-3 text-right text-base font-bold tabular-nums text-emerald-700">{money(r.net)}</td>
                  </tr>
                </tbody>
              </table>
              <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
                {r.notes.map((n) => (
                  <li key={n} className="flex gap-1.5">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    {n}
                  </li>
                ))}
              </ul>
            </div>

            {across.length > 1 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-base font-bold text-navy-950">
                  <Globe2 className="h-4 w-4 text-orange-600" aria-hidden /> The same salary in each country
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {money(gross)} converted at our latest exchange rates, take-home shown in {convert(1, c.currency, show, rates) === null ? c.currency : show}. US uses Texas, Canada Ontario, the UK England.
                </p>
                <ul className="mt-4 space-y-2.5">
                  {across.map((x) => (
                    <li key={x.slug}>
                      <button type="button" onClick={() => choose(x.slug)} className="group w-full text-left">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className={`font-medium ${x.slug === slug ? "text-orange-700" : "text-navy-900 group-hover:text-orange-700"}`}>{x.name}</span>
                          <span className="tabular-nums text-slate-700">
                            ≈{money((convert(x.net, c.currency, show, rates) ?? x.net) / 12, convert(x.net, c.currency, show, rates) === null ? c.currency : show)}<span className="text-xs text-slate-400"> /mo</span>
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${x.slug === slug ? "bg-orange-500" : "bg-navy-700/70"}`} style={{ width: `${(x.net / across[0].net) * 100}%` }} />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-slate-500">Take-home isn&apos;t the whole story: rent and living costs differ a lot. Compare them with the salary and living-expense calculator.</p>
              </div>
            )}

            <EmailResults tool="take-home-pay-calculator" heading="Your take-home pay" rows={rows} />
          </>
        )}
      </div>
    </div>
  );
}
