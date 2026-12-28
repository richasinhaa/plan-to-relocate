import Image from "next/image";
import { Check, Download } from "lucide-react";
import type { Infographic } from "@/lib/infographics";
import { PinterestIcon } from "@/components/article/engage";

/** The guide's infographic, drawn in the page (sharp at any size); the same content is offered as an image to save. */
export function InfographicFigure({ ig, imageUrl, pinUrl, className }: { ig: Infographic; imageUrl?: string; pinUrl?: string; className?: string }) {
  return (
    <figure className={`not-prose ${className ?? ""}`} aria-label={`Infographic: ${ig.title}`}>
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_-32px_rgb(2_30_57/0.45)]">
        <div className="relative overflow-hidden bg-linear-to-br from-navy-900 via-navy-950 to-[#03101f] px-6 pb-6 pt-5 sm:px-8 sm:pb-7 sm:pt-6">
          <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(249_115_22/0.35),transparent)]" />
          <div className="relative text-[11px] font-bold uppercase tracking-[0.18em] text-orange-300 sm:text-xs">At a glance</div>
          <h2 className="relative mt-2 text-2xl font-bold leading-tight tracking-tight text-white sm:text-[1.7rem]">{ig.title}</h2>
          {ig.subtitle && <p className="relative mt-2 max-w-2xl text-[0.95rem] leading-snug text-slate-200">{ig.subtitle}</p>}
        </div>

        <div className="bg-linear-to-b from-[#f4f7fb] to-white px-5 py-6 sm:px-8 sm:py-7">
          {ig.type === "stats" && (
            <div className={`grid gap-3 sm:gap-4 ${ig.items.length === 4 ? "sm:grid-cols-2" : "sm:grid-cols-3"} ${ig.items.length <= 2 ? "sm:grid-cols-2" : ""}`}>
              {ig.items.map((s, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="font-display text-[1.75rem] font-extrabold leading-none tracking-tight text-orange-600 sm:text-3xl">{s.value}</div>
                  <div className="mt-2 text-sm font-semibold leading-snug text-navy-900">{s.label}</div>
                  {s.note && <div className="mt-1 text-xs leading-snug text-slate-500">{s.note}</div>}
                </div>
              ))}
            </div>
          )}

          {ig.type === "steps" && (
            <ol className="relative space-y-4">
              {ig.items.map((s, i) => (
                <li key={i} className="relative flex gap-4">
                  {i < ig.items.length - 1 && <span aria-hidden className="absolute left-[17px] top-10 h-[calc(100%-1rem)] w-0.5 bg-orange-200" />}
                  <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600 text-sm font-bold text-white shadow-[0_6px_16px_-6px_rgb(234_88_12/0.8)]">{i + 1}</span>
                  <div className="min-w-0 pt-1.5">
                    <div className="font-semibold leading-snug text-navy-950">{s.title}</div>
                    {s.text && <div className="mt-0.5 text-sm leading-snug text-slate-600">{s.text}</div>}
                  </div>
                </li>
              ))}
            </ol>
          )}

          {ig.type === "compare" && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="grid grid-cols-[1.1fr_1fr_1fr] bg-navy-900 text-xs font-bold uppercase tracking-wider text-white sm:text-sm">
                <div className="px-3 py-2.5 sm:px-4" />
                <div className="px-3 py-2.5 text-orange-300 sm:px-4">{ig.columns[0]}</div>
                <div className="px-3 py-2.5 text-sky-300 sm:px-4">{ig.columns[1]}</div>
              </div>
              {ig.rows.map((r, i) => (
                <div key={i} className={`grid grid-cols-[1.1fr_1fr_1fr] text-sm ${i % 2 ? "bg-slate-50" : "bg-white"}`}>
                  <div className="px-3 py-2.5 font-semibold text-navy-900 sm:px-4">{r.label}</div>
                  <div className="px-3 py-2.5 text-slate-800 sm:px-4">{r.a}</div>
                  <div className="px-3 py-2.5 text-slate-800 sm:px-4">{r.b}</div>
                </div>
              ))}
            </div>
          )}

          {ig.type === "checklist" && (
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {ig.items.map((c, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-snug text-navy-900">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600"><Check className="h-3.5 w-3.5 text-white" aria-hidden /></span>
                  {c.text}
                </li>
              ))}
            </ul>
          )}
        </div>

        <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 text-xs text-slate-500 sm:px-8">
          <span>Source: {ig.source}{ig.asOf ? ` · As of ${ig.asOf}` : ""}</span>
          <span className="flex items-center gap-1.5 font-semibold text-navy-900">
            <Image src="/brand/plantorelocate-emblem.svg" alt="" width={22} height={18} />
            plantorelocate.com
          </span>
        </figcaption>
      </div>
      {(pinUrl || imageUrl) && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {pinUrl && (
            <a href={pinUrl} target="_blank" rel="noopener noreferrer nofollow" data-track="share" className="inline-flex items-center gap-1.5 rounded-full bg-[#E60023] px-3.5 py-1.5 font-semibold text-white transition hover:bg-[#c8001e]">
              <PinterestIcon className="h-4 w-4 [&_path]:fill-white" /> Save infographic
            </a>
          )}
          {imageUrl && (
            <a href={imageUrl} download className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-navy-900 transition hover:border-slate-400">
              <Download className="h-4 w-4" aria-hidden /> Download image
            </a>
          )}
        </div>
      )}
    </figure>
  );
}
