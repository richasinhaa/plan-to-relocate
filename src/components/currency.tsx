"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Dropdown } from "@/components/dropdown";
import { formatMoney } from "@/lib/format";
import { convert, SUPPORTED_CURRENCIES, type Rate } from "@/lib/tools/currency";
import { CURRENCY_COOKIE } from "@/lib/currency-pref";

/**
 * The visitor's chosen currency, picked once (header, menu or any calculator) and remembered in a cookie for a year.
 * Prices keep their local currency and show "≈" the amount in the chosen one next to them; calculators start in it.
 */
type Ctx = { pref: string | null; setPref: (c: string | null) => void; rates: Rate[] };
const CurrencyCtx = createContext<Ctx>({ pref: null, setPref: () => {}, rates: [] });

export function CurrencyProvider({ initial, rates, children }: { initial: string | null; rates: Rate[]; children: React.ReactNode }) {
  const [pref, setState] = useState(initial);
  const setPref = useCallback((c: string | null) => {
    setState(c);
    document.cookie = c ? `${CURRENCY_COOKIE}=${c}; path=/; max-age=31536000; samesite=lax` : `${CURRENCY_COOKIE}=; path=/; max-age=0; samesite=lax`;
  }, []);
  const v = useMemo(() => ({ pref, setPref, rates }), [pref, setPref, rates]);
  return <CurrencyCtx.Provider value={v}>{children}</CurrencyCtx.Provider>;
}

export const useCurrency = () => useContext(CurrencyCtx);

/** A calculator's own currency that starts in the visitor's choice and follows it when they change it in the header or menu. */
export function usePrefCurrency(fallback: string) {
  const { pref } = useCurrency();
  const [currency, setCurrency] = useState(pref ?? fallback);
  const [seen, setSeen] = useState(pref);
  if (pref !== seen) {
    setSeen(pref);
    if (pref) setCurrency(pref);
  }
  return [currency, setCurrency] as const;
}

/** The amount in the visitor's chosen currency, or null when none is chosen, it's the same currency or no rate exists. */
export function useInPref() {
  const { pref, rates } = useCurrency();
  return useCallback((value: number, currency: string) => {
    if (!pref || pref === currency) return null;
    const v = convert(value, currency, pref, rates);
    return v === null ? null : formatMoney(v, pref);
  }, [pref, rates]);
}

/** "≈ £1,234" beside a price in another currency. Renders nothing when there's nothing to add. */
export function Approx({ value, currency, className = "text-xs font-normal text-slate-500" }: { value: number; currency: string; className?: string }) {
  const text = useInPref()(value, currency);
  return text ? <span className={className}> ≈ {text}</span> : null;
}

const OPTIONS = [{ value: "", label: "Local currency" }, ...SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))];

/** The site-wide currency picker. */
export function CurrencyPicker({ className, compact }: { className?: string; compact?: boolean }) {
  const { pref, setPref } = useCurrency();
  return (
    <Dropdown
      ariaLabel="Show prices in"
      value={pref ?? ""}
      onChange={(v) => setPref(v || null)}
      options={compact ? OPTIONS.map((o) => (o.value ? o : { ...o, label: "Local" })) : OPTIONS}
      className={className}
      menuClassName="min-w-40"
    />
  );
}
