"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import clsx from "clsx";

type Col = { key: string; label: string; type?: "text" | "url" | "date" | "select" | "textarea"; options?: { value: string; label: string }[]; width?: string };

/** Repeating rows (sources, FAQs, links) serialised into one hidden JSON field. */
export function RowsEditor({ name, columns, initial, addLabel }: { name: string; columns: Col[]; initial: Record<string, string>[]; addLabel: string }) {
  const [rows, setRows] = useState<Record<string, string>[]>(initial);
  const blank = () => Object.fromEntries(columns.map((c) => [c.key, c.type === "select" ? c.options?.[0]?.value ?? "" : ""]));
  const set = (i: number, k: string, v: string) => setRows((r) => r.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  const cls = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-base sm:py-1.5 sm:text-sm";
  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {columns.map((c) => (
              <label key={c.key} className={clsx(c.width ?? "min-w-40 flex-1", "max-sm:w-full max-sm:min-w-0 max-sm:flex-none")}>
                <span className="text-xs text-slate-500">{c.label}</span>
                {c.type === "select" ? (
                  <select value={row[c.key] ?? ""} onChange={(e) => set(i, c.key, e.target.value)} className={cls}>
                    {c.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : c.type === "textarea" ? (
                  <textarea value={row[c.key] ?? ""} onChange={(e) => set(i, c.key, e.target.value)} rows={3} className={cls} />
                ) : (
                  <input type={c.type ?? "text"} value={row[c.key] ?? ""} onChange={(e) => set(i, c.key, e.target.value)} className={cls} />
                )}
              </label>
            ))}
            <button type="button" aria-label="Remove row" onClick={() => setRows((r) => r.filter((_, j) => j !== i))} className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-700 max-sm:mt-0 max-sm:ml-auto">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows((r) => [...r, blank()])} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:underline">
        <Plus className="h-4 w-4" /> {addLabel}
      </button>
    </div>
  );
}
