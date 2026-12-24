"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import type { CardImage } from "@/components/ui";

export type GuideItem = { id: string; href: string; title: string; pillar: string; pillarLabel: string; country?: string | null; date: string | null; image: CardImage };

export type GuideTab = { pillar: string; label: string; total: number; href: string | null };

/**
 * Latest guides with topic tabs; the tabs only filter what is already on the page. A "See all" button under the grid
 * leads to every guide (or every guide on the chosen topic), so nothing is out of reach on a phone.
 */
export function GuideTabs({ guides, tabs, total }: { guides: GuideItem[]; tabs: GuideTab[]; total: number }) {
  const [tab, setTab] = useState("ALL");
  // Guides with a photo first, so the grid never opens with empty boxes; phones show four.
  const list = tab === "ALL" ? guides : guides.filter((g) => g.pillar === tab);
  const shown = [...list.filter((g) => g.image), ...list.filter((g) => !g.image)].slice(0, 8);
  const btn = (key: string, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => setTab(key)}
      aria-pressed={tab === key}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${tab === key ? "bg-orange-600 text-white ring-orange-600" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-100"}`}
    >
      {label}
    </button>
  );
  return (
    <>
      {/* Wraps onto more lines on small screens, so every topic is visible without sideways scrolling. */}
      <div className="mb-5 flex flex-wrap gap-2 sm:mb-6" role="group" aria-label="Filter guides by topic">
        {btn("ALL", "All guides")}
        {tabs.map((t) => btn(t.pillar, t.label))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {shown.map((g, i) => (
          <Link
            key={g.id}
            href={g.href}
            className={`${i >= 4 ? "max-sm:hidden " : ""}group flex overflow-hidden rounded-2xl border sm:flex-col border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.3)]`}
          >
            <div className="relative w-24 shrink-0 overflow-hidden bg-linear-to-br from-sky-100 via-white to-orange-100 max-sm:min-h-24 sm:aspect-[16/10] sm:w-auto">
              {g.image ? (
                <Image src={g.image.url} alt={g.image.alt} fill sizes="(min-width: 1024px) 290px, (min-width: 640px) 50vw, 96px" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
              ) : (
                <div aria-hidden className="absolute inset-0">
                  <div className="bg-grid absolute inset-0 opacity-40" />
                  <Image src="/brand/plantorelocate-emblem.svg" alt="" width={70} height={58} className="absolute left-1/2 top-1/2 w-10 -translate-x-1/2 sm:w-16 -translate-y-1/2 opacity-80" />
                </div>
              )}
              <div className="absolute bottom-3 left-3 hidden gap-1.5 sm:flex">
                <span className="rounded-md bg-orange-600 px-2 py-0.5 text-xs font-semibold text-white">{g.pillarLabel}</span>
                {g.country && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-xs font-semibold text-navy-900">
                    <MapPin className="h-3 w-3 text-orange-600" aria-hidden /> {g.country}
                  </span>
                )}
              </div>
              {g.country && (
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy-950/85 to-transparent px-1.5 pb-1 pt-4 text-center text-[0.62rem] font-bold uppercase tracking-wider text-white sm:hidden">{g.country}</div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
              <div className="mb-1 text-[0.68rem] font-semibold uppercase tracking-wider text-orange-700 sm:hidden">{g.pillarLabel}</div>
              <div className="font-display font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{g.title}</div>
              {g.date && (
                <div className="mt-auto flex items-center gap-1.5 pt-2 text-xs text-slate-500 sm:pt-3">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {g.date}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
      {(() => {
        const t = tabs.find((x) => x.pillar === tab);
        const more = t?.href ? { href: t.href, label: `See all ${t.total} ${t.label.toLowerCase()} guides` } : { href: "/all-guides/", label: `See all ${total} guides` };
        return (
          <div className="mt-8 flex justify-center">
            <Link href={more.href} className="inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600">
              {more.label} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        );
      })()}
    </>
  );
}
