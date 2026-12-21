import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("rounded-2xl border border-slate-200 bg-white p-5 sm:p-6", className)}>{children}</div>;
}

export function LinkCard({ href, title, children, eyebrow }: { href: string; title: string; children?: ReactNode; eyebrow?: string }) {
  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-navy-600/40 hover:bg-slate-50"
    >
      {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{eyebrow}</div>}
      <div className="text-lg font-semibold leading-snug text-navy-900 group-hover:text-navy-700">{title}</div>
      {children && <div className="mt-1.5 text-sm leading-relaxed text-slate-600">{children}</div>}
    </Link>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "official" | "estimate" | "neutral" | "own"; children: ReactNode }) {
  const tones = {
    official: "bg-emerald-50 text-emerald-700",
    estimate: "bg-amber-50 text-amber-700",
    own: "bg-sky-50 text-sky-800",
    neutral: "bg-slate-100 text-slate-600",
  } as const;
  return <span className={clsx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function PrimaryButton({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex items-center justify-center rounded-xl bg-orange-600 px-5 py-3 text-[1.05rem] font-bold text-white transition-colors hover:bg-orange-700",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function SecondaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-navy-900 transition-colors hover:border-slate-400"
    >
      {children}
    </Link>
  );
}

export function SectionHeading({ title, intro, action }: { title: string; intro?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-[1.75rem]">{title}</h2>
        {intro && <p className="mt-1 max-w-2xl text-slate-600">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, intro, meta, children }: { title: string; intro?: string | null; meta?: ReactNode; children?: ReactNode }) {
  return (
    <div className="pb-6 pt-2 sm:pb-8">
      <h1 className="text-[2.1rem] font-bold leading-tight tracking-tight text-navy-900 sm:text-5xl">{title}</h1>
      {intro && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-slate-600">{intro}</p>}
      {meta && <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500">{meta}</div>}
      {children}
    </div>
  );
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-mist-200 bg-mist-50 p-5">
      <div className="font-semibold text-navy-900">{title}</div>
      <div className="mt-1 text-sm leading-relaxed text-slate-700">{children}</div>
    </div>
  );
}

export function Disclaimer({ children }: { children: ReactNode }) {
  return <p className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-500">{children}</p>;
}
