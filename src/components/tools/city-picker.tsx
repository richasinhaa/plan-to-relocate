"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type PickerCity = { slug: string; name: string; ready: boolean };

/**
 * Site-styled city dropdown (the browser's native select looks out of place on iPhone). Cities without enough
 * verified prices are listed too, greyed out as "Prices coming soon", so visitors see what is on the way.
 */
export function CityPicker({ label, value, cities, onChange }: { label: string; value: string; cities: PickerCity[]; onChange: (slug: string) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const current = cities.find((c) => c.slug === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    document.addEventListener("keydown", esc);
    root.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const ready = cities.filter((c) => c.ready);
  const soon = cities.filter((c) => !c.ready);

  return (
    <div ref={root} className="relative">
      <span id={`${id}-l`} className="text-sm font-medium">
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-l`}
        onClick={() => setOpen((o) => !o)}
        className={`mt-1 flex w-full items-center justify-between rounded-xl border bg-white px-3 py-2.5 text-left text-base transition ${open ? "border-navy-700 ring-2 ring-navy-700/15" : "border-slate-300 hover:border-slate-400"}`}
      >
        <span className="font-medium text-navy-900">{current?.name ?? "Choose a city"}</span>
        <ChevronDown className={`size-4 text-slate-500 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-labelledby={`${id}-l`}
          className="absolute inset-x-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-navy-900/10"
        >
          {ready.map((c) => (
            <li
              key={c.slug}
              role="option"
              aria-selected={c.slug === value}
              tabIndex={0}
              onClick={() => {
                onChange(c.slug);
                setOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onChange(c.slug);
                  setOpen(false);
                }
              }}
              className={`flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-[15px] outline-none hover:bg-mist-50 focus-visible:bg-mist-50 ${c.slug === value ? "bg-mist-50 font-semibold text-navy-900" : "text-slate-700"}`}
            >
              {c.name}
              {c.slug === value && <Check className="size-4 text-orange-600" aria-hidden />}
            </li>
          ))}
          {soon.length > 0 && (
            <>
              <li role="presentation" className="mx-3 mb-1 mt-2 border-t border-slate-100 pt-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Prices coming soon
              </li>
              {soon.map((c) => (
                <li key={c.slug} role="option" aria-selected={false} aria-disabled className="flex items-center justify-between px-3 py-2 text-[15px] text-slate-400">
                  {c.name}
                  <span className="text-xs">Being checked</span>
                </li>
              ))}
            </>
          )}
        </ul>
      )}
    </div>
  );
}
