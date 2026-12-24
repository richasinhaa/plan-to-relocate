import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight, MapPin } from "lucide-react";
import { guideCountry } from "@/lib/guide-country";
import type { ReactNode } from "react";

export function Container({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return <div id={id} className={clsx("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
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

export type CardImage = { url: string; alt: string; width: number; height: number } | null | undefined;

/**
 * Article card with the featured image on top; a branded panel stands in until an image is added.
 * On phones it becomes a compact row (small thumbnail beside the title), so a list of guides doesn't turn into a
 * long scroll of big pictures.
 */
export function ArticleCard({ href, title, children, eyebrow, image }: { href: string; title: string; children?: ReactNode; eyebrow?: string; image?: CardImage }) {
  const country = guideCountry(href);
  return (
    <Link
      href={href}
      className="group flex overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgb(2_30_57/0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.25)] sm:flex-col sm:rounded-3xl"
    >
      <div className="relative w-24 shrink-0 overflow-hidden bg-navy-950 max-sm:min-h-24 sm:aspect-[16/9] sm:w-auto">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 96px"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div aria-hidden className="absolute inset-0">
            <div className="bg-grid absolute inset-0 opacity-60" />
            <div className="absolute -right-24 -top-24 h-72 w-72 bg-[radial-gradient(closest-side,rgb(234_88_12/0.4),transparent)]" />
            <div className="absolute -bottom-24 -left-24 h-72 w-72 bg-[radial-gradient(closest-side,rgb(14_165_233/0.3),transparent)]" />
            <Image src="/brand/plantorelocate-emblem.svg" alt="" width={84} height={70} className="absolute left-1/2 top-1/2 w-11 -translate-x-1/2 -translate-y-1/2 opacity-90 sm:w-20" />
          </div>
        )}
        <div className="absolute left-4 top-4 hidden flex-wrap gap-1.5 sm:flex">
          {eyebrow && <div className="rounded-full bg-white/95 px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-navy-900">{eyebrow}</div>}
          {country && (
            <div className="inline-flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-1 text-[0.7rem] font-semibold uppercase tracking-wider text-white">
              <MapPin className="h-3 w-3" aria-hidden /> {country}
            </div>
          )}
        </div>
        {country && (
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy-950/85 to-transparent px-1.5 pb-1 pt-4 text-center text-[0.62rem] font-bold uppercase tracking-wider text-white sm:hidden">{country}</div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-6">
        {eyebrow && <div className="mb-1 text-[0.68rem] font-semibold uppercase tracking-wider text-orange-700 sm:hidden">{eyebrow}</div>}
        <div className="font-display text-[0.98rem] font-semibold leading-snug text-navy-900 group-hover:text-orange-700 sm:text-xl">{title}</div>
        {children && <div className="mt-1 line-clamp-2 text-[0.85rem] leading-snug text-slate-600 sm:mt-2 sm:line-clamp-3 sm:text-[0.95rem] sm:leading-relaxed">{children}</div>}
      </div>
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
          ? "border border-white/20 bg-white/10 text-white hover:bg-white/15"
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
