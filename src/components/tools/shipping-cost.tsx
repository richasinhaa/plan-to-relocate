"use client";

import { useCurrency } from "@/components/currency";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Box, Car, CircleCheck, FileText, Leaf, Plus, ShieldCheck, Trophy, X } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { formatMoney } from "@/lib/format";
import { CUSTOMS, DESTINATIONS, FT3_TO_M3, bestContainer, compareQuotes, containerFit, roomsWeightKg, type Quote } from "@/lib/tools/shipping";
import { EmailResults } from "./email-results";
import { CurrencySelect, NumberField, num } from "./fields";

type QuoteInput = { name: string; freight: number | ""; destination: number | ""; insurancePct: number | ""; storage: number | ""; other: number | "" };
const blank = (i: number): QuoteInput => ({ name: `Mover ${i + 1}`, freight: "", destination: "", insurancePct: "", storage: "", other: "" });

function Step({ n, title, children, intro }: { n: number; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{n}</span>
        <h2 className="text-lg font-bold text-navy-950">{title}</h2>
      </div>
      {intro && <p className="mt-2 text-sm text-slate-600">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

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

export function ShippingCost({ initialCountry = "united-kingdom" }: { initialCountry?: string }) {
  const { pref } = useCurrency();
  const router = useRouter();
  const [to, setTo] = useState(initialCountry);
  const dest = DESTINATIONS.find((d) => d.slug === to) ?? DESTINATIONS[0];
  const [fromEu, setFromEu] = useState<"no" | "yes">("no");
  const [rooms, setRooms] = useState<number | "">("");
  const [volume, setVolume] = useState<number | "">("");
  const [unit, setUnit] = useState<"m3" | "ft3">("m3");
  const [currency, setCurrency] = useState(() => pref ?? "USD");
  const [value, setValue] = useState<number | "">("");
  const [quotes, setQuotes] = useState<QuoteInput[]>([blank(0), blank(1)]);
  const money = (v: number) => formatMoney(v, currency);

  const choose = (s: string) => {
    setTo(s);
    router.replace(`?country=${s}`, { scroll: false });
  };

  const weightKg = roomsWeightKg(num(rooms));
  const m3 = unit === "m3" ? num(volume) : num(volume) * FT3_TO_M3;
  const fits = m3 > 0 ? containerFit(m3) : [];
  const best = m3 > 0 ? bestContainer(m3) : null;
  const shared = m3 > 0 && m3 < 15;
  const results = compareQuotes(
    quotes.map<Quote>((q) => ({ name: q.name.trim() || "Mover", freight: num(q.freight), destination: num(q.destination), insurancePct: num(q.insurancePct), storage: num(q.storage), other: num(q.other) })),
    num(value),
    m3,
  );
  const cheapest = results.length > 1 ? results.reduce((a, b) => (b.total < a.total ? b : a)) : null;
  const c = CUSTOMS[to];
  const euMove = dest.eu && fromEu === "yes";

  const set = (i: number, k: keyof QuoteInput, v: QuoteInput[keyof QuoteInput]) => setQuotes((qs) => qs.map((q, j) => (j === i ? { ...q, [k]: v } : q)));

  const rows = [
    { label: "Moving to", value: dest.name },
    ...(num(rooms) ? [{ label: "Estimated weight", value: `About ${Math.round(weightKg).toLocaleString("en-US")} kg (${(num(rooms) * 1000).toLocaleString("en-US")} lb) for ${rooms} rooms` }] : []),
    ...(m3 ? [{ label: "Volume", value: `${m3.toFixed(1)} m³` }, { label: "Container", value: shared ? "Shared container (groupage), priced by volume" : best ? `${best.name}, about ${Math.round(best.fill * 100)}% full` : "More than one container" }] : []),
    ...results.map((r) => ({ label: `${r.name} total`, value: `${money(r.total)}${r.perM3 ? ` (${money(r.perM3)} per m³)` : ""}` })),
    { label: "Customs", value: euMove ? "Moving within the EU: no customs" : c.relief },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Step n={1} title="Where you're moving and how much" intro="Movers price on the size of your load, so start there.">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="text-sm font-medium text-navy-900">Moving to</span>
                <Dropdown ariaLabel="Moving to" value={to} onChange={choose} options={DESTINATIONS.map((d) => ({ value: d.slug, label: d.name }))} className="mt-1 rounded-xl px-3 py-2.5" />
              </div>
              {dest.eu && (
                <div>
                  <span className="text-sm font-medium text-navy-900">Moving from another EU country?</span>
                  <div className="mt-1.5">
                    <Toggle label="Moving from another EU country?" value={fromEu} onChange={setFromEu} options={[{ value: "no", label: "No" }, { value: "yes", label: "Yes" }]} />
                  </div>
                </div>
              )}
            </div>
            <NumberField label="Furnished rooms you're shipping" value={rooms} onChange={setRooms} hint="Count bedrooms, living and dining rooms, kitchen, office, garage or storage" />
            {num(rooms) > 0 && (
              <p className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3.5 text-sm text-slate-700">
                <Box className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden />
                <span>
                  About <b>{Math.round(weightKg).toLocaleString("en-US")} kg</b> ({(num(rooms) * 1000).toLocaleString("en-US")} lb), using the US Department of Defense planning estimate of
                  roughly 1,000 lb a room. A full home is often lighter or heavier: a mover&apos;s survey gives the real figure.
                </span>
              </p>
            )}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-navy-900">Volume from your mover&apos;s survey</span>
                <Toggle label="Volume unit" value={unit} onChange={setUnit} options={[{ value: "m3", label: "m³" }, { value: "ft3", label: "cu ft" }]} />
              </div>
              <div className="mt-2">
                <NumberField label="" value={volume} onChange={setVolume} suffix={unit === "m3" ? "m³" : "cu ft"} hint="Every quote should state it. Ask for a video or home survey if it doesn't." />
              </div>
            </div>
          </div>
        </Step>

        <Step n={2} title="Which container it fits" intro="Shipping-line figures for standard containers. No load fills one completely, so we suggest the next size up above 85% full.">
          {!m3 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Enter the volume to see how full each container would be.</div>
          ) : (
            <div className="space-y-4">
              <div className={`flex items-start gap-2 rounded-2xl p-4 text-sm ${shared || best ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {shared ? (
                  <span><b>A shared container is likely cheaper.</b> At {m3.toFixed(1)} m³ you&apos;d fill under half a 20 ft container, so ask for groupage (shared) prices, charged by volume, as well as your own container.</span>
                ) : best ? (
                  <span><b>{best.name}</b>: {m3.toFixed(1)} m³ fills about {Math.round(best.fill * 100)}% of its {best.capacityM3} m³.</span>
                ) : (
                  <span><b>More than one container.</b> {m3.toFixed(1)} m³ is more than a 40 ft high cube holds comfortably: ask movers about two containers or what to leave behind.</span>
                )}
              </div>
              <ul className="space-y-3">
                {fits.map((f) => (
                  <li key={f.id}>
                    <div className="flex justify-between text-sm">
                      <span className={`font-medium ${best?.id === f.id && !shared ? "text-orange-700" : "text-navy-900"}`}>{f.name}</span>
                      <span className="tabular-nums text-slate-600">{f.capacityM3} m³ · {f.fits ? `${Math.round(f.fill * 100)}% full` : "too small"}</span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${!f.fits ? "bg-rose-400" : f.fill > 0.85 ? "bg-amber-400" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, f.fill * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Step>
      </div>

      <Step n={3} title="Compare your movers' quotes" intro="Quotes rarely include the same things. Put each one in the same boxes to see the real total.">
        <div className="grid gap-4 sm:grid-cols-[200px_1fr] sm:items-end">
          <CurrencySelect value={currency} onChange={setCurrency} label="Currency of the quotes" />
          <NumberField label="Value of your belongings (for insurance)" value={value} onChange={setValue} suffix={currency} hint="What it would cost to replace them" />
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {quotes.map((q, i) => (
            <div key={i} className="relative rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              {quotes.length > 1 && (
                <button type="button" aria-label={`Remove ${q.name}`} onClick={() => setQuotes((qs) => qs.filter((_, j) => j !== i))} className="absolute right-2 top-2 rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700">
                  <X className="h-4 w-4" />
                </button>
              )}
              <input value={q.name} onChange={(e) => set(i, "name", e.target.value)} maxLength={40} aria-label="Mover's name" className="w-[85%] bg-transparent text-base font-bold text-navy-950 outline-none" />
              <div className="mt-3 space-y-3">
                <NumberField label="Packing and freight" value={q.freight} onChange={(v) => set(i, "freight", v)} suffix={currency} />
                <NumberField label="Destination charges" value={q.destination} onChange={(v) => set(i, "destination", v)} suffix={currency} hint="Port, customs clearance and delivery, if not included" />
                <NumberField label="Insurance rate" value={q.insurancePct} onChange={(v) => set(i, "insurancePct", v)} suffix="%" step="0.1" />
                <NumberField label="Storage" value={q.storage} onChange={(v) => set(i, "storage", v)} suffix={currency} />
                <NumberField label="Anything else" value={q.other} onChange={(v) => set(i, "other", v)} suffix={currency} hint="Crating, shuttle truck, extra stairs" />
              </div>
            </div>
          ))}
          {quotes.length < 3 && (
            <button type="button" onClick={() => setQuotes((qs) => [...qs, blank(qs.length)])} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 hover:border-orange-300 hover:text-orange-700">
              <Plus className="h-5 w-5" aria-hidden /> Add a quote
            </button>
          )}
        </div>
        {results.length > 0 && (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Mover</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Insurance</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Per m³</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.name} className={`border-t border-slate-100 ${cheapest?.name === r.name ? "bg-emerald-50/70" : ""}`}>
                    <td className="px-4 py-3 font-medium text-navy-900">
                      <span className="flex items-center gap-1.5">
                        {cheapest?.name === r.name && <Trophy className="h-4 w-4 text-emerald-600" aria-label="Lowest total" />}
                        {r.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">{money(r.insurance)}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-navy-950">{money(r.total)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">{r.perM3 ? money(r.perM3) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Step>

      <Step n={4} title={`Customs in ${dest.name}`}>
        {euMove ? (
          <p className="flex items-start gap-2 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Moving between EU countries means no customs declaration and no import duty on your belongings. A car still has to be registered, and may be taxed, in {dest.name}.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-emerald-50/70 p-4 md:col-span-2">
              <div className="flex items-center gap-2 font-semibold text-emerald-900">
                <ShieldCheck className="h-5 w-5" aria-hidden /> Duty-free if you qualify: {c.relief}
              </div>
              <ul className="mt-2 space-y-1.5 text-sm text-emerald-950">
                {c.conditions.map((x) => (
                  <li key={x} className="flex gap-2"><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />{x}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 font-semibold text-navy-900"><FileText className="h-4 w-4 text-orange-600" aria-hidden /> Paperwork</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{c.forms.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 font-semibold text-navy-900"><Ban className="h-4 w-4 text-rose-600" aria-hidden /> Not covered</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{c.excluded.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            {c.car && (
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 font-semibold text-navy-900"><Car className="h-4 w-4 text-sky-600" aria-hidden /> Bringing a car</div>
                <p className="mt-2 text-sm text-slate-700">{c.car}</p>
              </div>
            )}
            {c.biosecurity && (
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-2 font-semibold text-navy-900"><Leaf className="h-4 w-4 text-emerald-600" aria-hidden /> Biosecurity</div>
                <p className="mt-2 text-sm text-slate-700">{c.biosecurity}</p>
              </div>
            )}
          </div>
        )}
      </Step>

      <EmailResults tool="shipping-cost-calculator" heading={`Shipping to ${dest.name}`} rows={rows} />
    </div>
  );
}
