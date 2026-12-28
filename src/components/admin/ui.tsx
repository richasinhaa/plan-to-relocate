import { Dropdown } from "@/components/dropdown";
import Link from "next/link";
import clsx from "clsx";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

export function AdminPage({ title, actions, children, intro }: { title: string; actions?: ReactNode; children: ReactNode; intro?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
          {intro && <div className="mt-1 text-sm text-slate-600">{intro}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-2xl border border-slate-200 bg-white p-4 sm:p-5", className)}>
      {title && <h2 className="mb-4 text-base font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

const inputCls = "mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base sm:py-2 sm:text-sm outline-none focus:border-navy-700 focus:ring-2 focus:ring-mist-200";

export function Field({ label, name, defaultValue, type = "text", hint, required, placeholder, maxLength, step }: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; hint?: ReactNode; required?: boolean; placeholder?: string; maxLength?: number; step?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}{required && <span className="text-red-600"> *</span>}</span>
      <input name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} maxLength={maxLength} step={step} className={inputCls} />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, name, defaultValue, rows = 6, hint, mono }: { label: string; name: string; defaultValue?: string | null; rows?: number; hint?: ReactNode; mono?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <textarea name={name} defaultValue={defaultValue ?? ""} rows={rows} className={clsx(inputCls, mono && "font-mono text-[13px] leading-relaxed")} />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Select({ label, name, defaultValue, options, hint, form }: { label: string; name: string; defaultValue?: string | null; options: { value: string; label: string }[]; hint?: ReactNode; form?: string }) {
  return (
    <div className="block">
      <span className="text-sm font-medium">{label}</span>
      <Dropdown name={name} form={form} ariaLabel={label} defaultValue={defaultValue ?? ""} options={options} className="mt-1 rounded-lg px-3 py-2.5 text-base sm:py-2 sm:text-sm" />
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </div>
  );
}

export function Checkbox({ label, name, defaultChecked, hint }: { label: string; name: string; defaultChecked?: boolean; hint?: ReactNode }) {
  return (
    <label className="flex items-start gap-2">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 sm:mt-1 sm:h-4 sm:w-4" />
      <span>
        <span className="text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}

export function Button({ children, variant = "primary", name, value, formAction }: { children: ReactNode; variant?: "primary" | "secondary" | "danger"; name?: string; value?: string; formAction?: (fd: FormData) => void | Promise<void> }) {
  const cls = {
    primary: "bg-navy-900 text-white hover:bg-navy-700",
    secondary: "border border-slate-300 bg-white text-navy-900 hover:bg-slate-50",
    danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button type="submit" name={name} value={value} formAction={formAction} className={clsx("min-h-11 rounded-lg px-4 py-2 text-sm font-semibold sm:min-h-0", cls)}>
      {children}
    </button>
  );
}

export function LinkButton({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  return (
    <Link href={href} className={clsx("inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold sm:min-h-0", variant === "primary" ? "bg-navy-900 text-white hover:bg-navy-700" : "border border-slate-300 bg-white hover:bg-slate-50")}>
      {children}
    </Link>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    PUBLISHED: "bg-emerald-50 text-emerald-700",
    VERIFIED: "bg-emerald-50 text-emerald-700",
    FACT_CHECKED: "bg-sky-50 text-sky-800",
    IN_REVIEW: "bg-amber-50 text-amber-700",
    NEEDS_REVIEW: "bg-red-50 text-red-700",
    DRAFT: "bg-slate-100 text-slate-600",
    ARCHIVED: "bg-slate-100 text-slate-400",
    RETIRED: "bg-slate-100 text-slate-400",
  };
  return <span className={clsx("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", tone[status] ?? "bg-slate-100")}>{status.replace("_", " ").toLowerCase()}</span>;
}

/** Adds the column name to each cell so the CSS in globals.css can show rows as cards on phones. */
function labelCells(rows: ReactNode, head: string[]): ReactNode {
  return Children.map(rows, (row) => {
    if (!isValidElement(row)) return row;
    const tr = row as ReactElement<{ children?: ReactNode }>;
    if (tr.type !== "tr") return row;
    let i = 0;
    const cells = Children.map(tr.props.children, (cell) => {
      if (!isValidElement(cell)) return cell;
      const label = head[i++] ?? "";
      return cloneElement(cell as ReactElement<Record<string, unknown>>, { "data-label": label });
    });
    return cloneElement(tr, {}, cells);
  });
}

/** headCells, when given, replaces what each header shows (e.g. sort links); head stays the plain labels used on phones. */
export function Table({ head, headCells, children }: { head: string[]; headCells?: ReactNode[]; children: ReactNode }) {
  return (
    <div className="admin-table overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-sm md:min-w-[640px]">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            {head.map((h, i) => (
              <th key={h} className="px-4 py-3 font-semibold">{headCells?.[i] ?? h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{labelCells(children, head)}</tbody>
      </table>
    </div>
  );
}

export function Flash({ message, tone = "info" }: { message?: string | null; tone?: "info" | "error" }) {
  if (!message) return null;
  return (
    <div className={clsx("mb-4 rounded-xl border p-3 text-sm", tone === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")}>
      {message}
    </div>
  );
}

/**
 * The count above a list: how many match the current search and filters, what those are, and the total when filtered,
 * e.g. "23 articles · Draft · Housing · matching “dubai” (of 154)".
 */
export function ResultCount({ shown, total, noun, filters = [], shownLimit }: { shown: number; total?: number; noun: [string, string]; filters?: (string | null | undefined | false)[]; shownLimit?: number }) {
  const active = filters.filter(Boolean) as string[];
  return (
    <p className="mb-3 text-sm text-slate-600" aria-live="polite">
      <span className="font-semibold text-navy-900 tabular-nums">{shown.toLocaleString("en-US")}</span> {shown === 1 ? noun[0] : noun[1]}
      {active.map((f) => (
        <span key={f}> · <span className="font-medium text-navy-900">{f}</span></span>
      ))}
      {total !== undefined && active.length > 0 && <span className="text-slate-500"> (of {total.toLocaleString("en-US")})</span>}
      {shownLimit !== undefined && shown > shownLimit && <span className="text-slate-500"> · showing the first {shownLimit.toLocaleString("en-US")}</span>}
    </p>
  );
}
