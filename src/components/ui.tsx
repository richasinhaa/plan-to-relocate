import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgb(2_30_57/0.04)] sm:p-7", className)}>{children}</div>;
}

export function LinkCard({ href, title, children, eyebrow }: { href: string; title: string; children?: ReactNode; eyebrow?: string }) {
  return (
    <Link
      href={href}
      className="group relative flex flex-col rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgb(2_30_57/0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.25)]"
    >
      <ArrowUpRight
        aria-hidden
        className="absolute right-5 top-5 h-5 w-5 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-600"
      />
      {eyebrow && (
        <div className="mb-3 inline-flex w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-slate-600">{eyebrow}</div>
      )}
      <div className="font-display pr-8 text-xl font-semibold leading-snug text-navy-900">{title}</div>
      {children && <div className="mt-2 text-[0.95rem] leading-relaxed text-slate-600">{children}</div>}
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
  return <span className={clsx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ring-current/10", tones[tone])}>{children}</span>;
}

export function PrimaryButton({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3.5 text-[1.05rem] font-bold text-white shadow-[0_10px_30px_-10px_rgb(216_75_5/0.7)] transition hover:-translate-y-0.5 hover:bg-orange-700",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function SecondaryButton({ href, children, dark }: { href: string; children: ReactNode; dark?: boolean }) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-semibold transition",
        dark
          ? "border border-white/20 bg-white/5 text-white backdrop-blur hover:bg-white/10"
          : "border border-slate-300 bg-white text-navy-900 hover:border-slate-400 hover:bg-slate-50",
      )}
    >
      {children}
    </Link>
  );
}

export function SectionHeading({ title, intro, action, eyebrow }: { title: string; intro?: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-[2.5rem] sm:leading-[1.1]">{title}</h2>
        {intro && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-600">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <div
      className={clsx(
        "mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em]",
        dark ? "border border-white/15 bg-white/5 text-amber-400" : "border border-orange-200 bg-orange-50 text-orange-700",
      )}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </div>
  );
}

export function PageHeader({ title, intro, meta, children }: { title: string; intro?: string | null; meta?: ReactNode; children?: ReactNode }) {
  return (
    <div className="pb-8 pt-2 sm:pb-12">
      <h1 className="max-w-4xl text-[2.4rem] font-bold leading-[1.05] tracking-tight text-navy-900 sm:text-6xl">{title}</h1>
      {intro && <p className="mt-5 max-w-3xl text-lg leading-relaxed text-slate-600 sm:text-xl">{intro}</p>}
      {meta && <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-500">{meta}</div>}
      {children}
    </div>
  );
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-mist-200 bg-linear-to-br from-mist-50 to-white p-6">
      <div className="font-semibold text-navy-900">{title}</div>
      <div className="mt-1 text-sm leading-relaxed text-slate-700">{children}</div>
    </div>
  );
}

export function Disclaimer({ children }: { children: ReactNode }) {
  return <p className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-500">{children}</p>;
}
