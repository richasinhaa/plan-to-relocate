"use client";

import { Approx } from "@/components/currency";
import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck, Landmark, ShieldCheck, Wallet } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { formatMoney } from "@/lib/format";
import { PLACES, RENT_SOURCES, calculateRent, defaultDeposit, depositCap, depositUnit, type Place } from "@/lib/tools/rent-afford";
import { EmailResults } from "./email-results";
import { NumberField, num } from "./fields";

const COUNTRY: Record<string, string> = {
  "united-states": "USA", canada: "Canada", "united-kingdom": "UK", ireland: "Ireland", netherlands: "Netherlands", germany: "Germany",
  portugal: "Portugal", australia: "Australia", singapore: "Singapore", "united-arab-emirates": "UAE",
};
const placeLabel = (p: Place) => (["ireland", "netherlands", "germany", "portugal", "singapore"].includes(p.country) ? p.name : `${p.name}, ${COUNTRY[p.country]}`);
const src = (id: string) => RENT_SOURCES.find((s) => s.id === id);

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

function Source({ id }: { id: string }) {
  const s = src(id);
  if (!s) return null;
  return (
    <span className="mt-1 inline-block text-xs text-slate-500">Source: {s.publisher}</span>
  );
}

export function RentAffordability({ initialPlace = "uk-eng" }: { initialPlace?: string }) {
  const [placeId, setPlaceId] = useState(initialPlace);
  const place = PLACES.find((p) => p.id === placeId) ?? PLACES[0];
  const [income, setIncome] = useState<number | "">("");
  const [period, setPeriod] = useState<"month" | "year">("year");
  const [basis, setBasis] = useState<"gross" | "net">(place.benchmark?.income === "net" ? "net" : "gross");
  const [rent, setRent] = useState<number | "">("");
  const [utilities, setUtilities] = useState<number | "">("");
  const [deposit, setDeposit] = useState<number | "">(defaultDeposit(place));
  const [cheques, setCheques] = useState("4");
  const cur = place.currency;
  const money = (v: number) => formatMoney(v, cur);
  const unit = depositUnit(place);

  const choosePlace = (id: string) => {
    const p = PLACES.find((x) => x.id === id)!;
    setPlaceId(id);
    setDeposit(defaultDeposit(p, num(rent)));
    if (p.benchmark) setBasis(p.benchmark.income === "net" ? "net" : "gross");
  };

  const r = useMemo(
    () => calculateRent({ place: placeId, income: num(income), incomePeriod: period, incomeBasis: basis, rent: num(rent), utilities: num(utilities), deposit: num(deposit), cheques: Number(cheques) }),
    [placeId, income, period, basis, rent, utilities, deposit, cheques],
  );
  const cap = depositCap(place, num(rent));
  const pct = r?.share ?? null;

  const rows = r
    ? [
        { label: "Place", value: placeLabel(place) },
        ...(r.maxRent !== null ? [{ label: `Rent within the ${r.benchmarkPct}% benchmark`, value: `${money(r.maxRent)} a month` }] : []),
        ...(pct !== null ? [{ label: "Share of income on housing", value: `${pct.toFixed(1)}%` }] : []),
        ...(r.upfront ? [{ label: "Cash to move in", value: money(r.upfront) }, { label: "Deposit", value: money(r.depositAmount) }] : []),
      ]
    : [];

  const statusBox =
    r && pct !== null && r.benchmarkPct !== null ? (
      r.status === "under" ? (
        <p className="flex gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900"><CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Your housing costs are within the {r.benchmarkPct}% benchmark used in {COUNTRY[place.country]}.</p>
      ) : (
        <p className="flex gap-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {r.status === "severe" ? `Above ${r.benchmarkSevere}%: HUD would count this as severely cost-burdened.` : `Above the ${r.benchmarkPct}% benchmark. Look for a lower rent, a roommate or a cheaper area, or check your budget with the living-expense calculator.`}
        </p>
      )
    ) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div>
          <span className="text-sm font-medium text-navy-900">Where are you renting?</span>
          <Dropdown ariaLabel="Where are you renting?" value={placeId} onChange={choosePlace} options={PLACES.map((p) => ({ value: p.id, label: placeLabel(p) }))} className="mt-1 rounded-xl px-3 py-2.5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-navy-900">Your household income</span>
            <div className="flex flex-wrap gap-2">
              <Toggle label="Income period" value={period} onChange={setPeriod} options={[{ value: "year", label: "Yearly" }, { value: "month", label: "Monthly" }]} />
              <Toggle label="Before or after tax" value={basis} onChange={setBasis} options={[{ value: "gross", label: "Before tax" }, { value: "net", label: "After tax" }]} />
            </div>
          </div>
          <div className="mt-2"><NumberField label="" value={income} onChange={setIncome} suffix={cur} hint={place.benchmark ? `The official benchmark here uses income ${place.benchmark.income === "net" ? "after tax" : "before tax"}.` : undefined} /></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Monthly rent you're looking at" value={rent} onChange={(v) => { setRent(v); setDeposit((d) => (cap !== null && num(d) === cap ? defaultDeposit(place, num(v)) : d)); }} suffix={cur} hint="Leave empty to see what you can afford" />
          <NumberField label="Utilities a month (optional)" value={utilities} onChange={setUtilities} suffix={cur} hint="Energy, water and internet" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label={`Deposit the landlord asks for (${unit})`} value={deposit} onChange={setDeposit} step="0.5" hint={cap !== null ? `Legal maximum here: ${cap} ${unit}` : "There's no legal cap here"} />
          {place.start.cheques && (
            <div>
              <span className="text-sm font-medium text-navy-900">Rent paid in how many cheques a year?</span>
              <Dropdown ariaLabel="Number of cheques" value={cheques} onChange={setCheques} options={["1", "2", "4", "6", "12"].map((v) => ({ value: v, label: v === "1" ? "1 (the whole year upfront)" : `${v} cheques` }))} className="mt-1 rounded-xl px-3 py-2.5" />
              <span className="mt-1 block text-xs text-slate-500">Agreed with the landlord. Fewer cheques often means a lower rent.</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {!r ? (
          <div className="flex h-full min-h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
            <Wallet className="h-8 w-8 text-orange-500" aria-hidden />
            <p className="mt-3 font-semibold text-navy-900">Enter your income to see the rent you can afford</p>
            <p className="mt-1 text-sm text-slate-600">Add a rent to see the cash you need to move in, and check the deposit against the law.</p>
          </div>
        ) : (
          <>
            <div className="rounded-3xl bg-navy-950 p-5 text-white sm:p-6">
              {r.maxRent !== null ? (
                <>
                  <div className="text-sm text-slate-300">Rent within the official {r.benchmarkPct}% benchmark</div>
                  <div className="mt-1 text-4xl font-bold tabular-nums">{money(r.maxRent)}<span className="text-lg font-medium text-slate-300"> a month</span></div>
                  {r.maxRent !== null && <Approx value={r.maxRent} currency={cur} className="block text-sm text-slate-300" />}
                  <p className="mt-2 text-sm text-slate-300">{num(utilities) ? `After ${money(num(utilities))} of utilities. ` : ""}{place.benchmark!.text}</p>
                  {!r.basisMatches && <p className="mt-2 rounded-xl bg-white/10 p-3 text-sm text-amber-200">This benchmark is measured on income {place.benchmark!.income === "net" ? "after tax" : "before tax"}. Switch the toggle and enter that figure for the exact test.</p>}
                </>
              ) : (
                <>
                  <div className="text-sm text-slate-300">No official affordability benchmark in {COUNTRY[place.country]}</div>
                  <p className="mt-2 text-sm text-slate-200">For comparison, housing agencies in the USA, Canada, the UK and Australia use 30% of income before tax: {money(r.monthlyIncome * 0.3)} a month for you.</p>
                </>
              )}
              {pct !== null && (
                <div className="mt-5">
                  <div className="flex justify-between text-sm"><span>Your housing costs</span><span className="font-semibold tabular-nums">{pct.toFixed(1)}% of income</span></div>
                  <div className="relative mt-2 h-3 rounded-full bg-white/15">
                    <div className={`h-full rounded-full ${r.status === "under" || r.status === null ? "bg-emerald-400" : r.status === "over" ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${Math.min(100, pct)}%` }} />
                    {r.benchmarkPct !== null && <div className="absolute -top-1 h-5 w-0.5 bg-white" style={{ left: `${r.benchmarkPct}%` }} title={`${r.benchmarkPct}% benchmark`} />}
                  </div>
                </div>
              )}
            </div>
            {statusBox}

            {r.upfront > 0 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2 font-semibold text-navy-900"><Wallet className="h-4 w-4 text-orange-600" aria-hidden /> Cash you need to move in</div>
                <dl className="mt-3 divide-y divide-slate-100 text-sm">
                  <div className="flex justify-between py-2"><dt className="text-slate-600">{place.start.cheques ? `First cheque (1 of ${cheques})` : place.start.rentWeeks ? `Rent in advance (${place.start.rentWeeks} weeks)` : place.start.rentMonths && place.start.rentMonths > 1 ? `Rent in advance (${place.start.rentMonths} months)` : "First month's rent"}</dt><dd className="font-semibold tabular-nums">{money(r.firstRent)}</dd></div>
                  <div className="flex justify-between py-2"><dt className="text-slate-600">Deposit ({num(deposit)} {num(deposit) === 1 ? unit.replace(/s$/, "") : unit}){r.overCap && <span className="ml-1 font-semibold text-red-700">above the legal maximum</span>}</dt><dd className="font-semibold tabular-nums">{money(r.depositAmount)}</dd></div>
                  {r.extras.map((e) => (
                    <div key={e.label} className="flex justify-between py-2"><dt className="text-slate-600">{e.label}</dt><dd className="font-semibold tabular-nums">{money(e.amount)}</dd></div>
                  ))}
                  <div className="flex justify-between pt-3 text-base"><dt className="font-semibold text-navy-900">Total</dt><dd className="text-right font-bold tabular-nums text-navy-950">{money(r.upfront)}<Approx value={r.upfront} currency={cur} className="block text-xs font-normal text-slate-500" /></dd></div>
                </dl>
                {r.monthlyFees > 0 && <p className="mt-3 text-sm text-slate-600">Plus {money(r.monthlyFees)} a month in the {(place.fees.monthly as { label: string }[])[0].label}.</p>}
                {r.overCap && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">The law here caps the deposit at {cap} {unit}&apos; rent. A landlord asking for more is breaking the rules: check the official source below.</p>}
              </div>
            )}
            <EmailResults tool="rent-affordability-calculator" heading={`Rent affordability: ${placeLabel(place)}`} rows={rows} />
          </>
        )}
      </div>

      <section className="lg:col-span-2" aria-labelledby="rent-rules">
        <h2 id="rent-rules" className="text-xl font-bold text-navy-950">Renting rules in {placeLabel(place)}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Landmark, t: "Deposit", body: place.deposit.text, s: place.deposit.src },
            { icon: Wallet, t: "Rent in advance", body: place.start.text ?? "No legal limit found on the official pages; ask what's due before you sign.", s: place.start.src },
            { icon: CircleAlert, t: "Fees", body: place.fees.text ?? "We couldn't confirm the rules on fees from an official page: ask for every charge in writing before you sign.", s: place.fees.src },
            { icon: ShieldCheck, t: "Deposit protection", body: place.protection.text ?? "No protection scheme found on the official pages.", s: place.protection.src },
          ].map(({ icon: Icon, t, body, s }) => (
            <div key={t} className="rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700">
              <div className="mb-1.5 flex items-center gap-2 font-semibold text-navy-900"><Icon className="h-4 w-4 text-orange-600" aria-hidden />{t}</div>
              {body}
              <div><Source id={s} /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
