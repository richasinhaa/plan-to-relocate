"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import type { CardImage } from "@/components/ui";

export type GuideItem = { id: string; href: string; title: string; pillar: string; pillarLabel: string; date: string | null; image: CardImage };

/** Latest guides with topic tabs; the tabs only filter what is already on the page. */
export function GuideTabs({ guides, tabs }: { guides: GuideItem[]; tabs: { pillar: string; label: string }[] }) {
  const [tab, setTab] = useState("ALL");
  const shown = (tab === "ALL" ? guides : guides.filter((g) => g.pillar === tab)).slice(0, 8);
  const btn = (key: string, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => setTab(key)}
      aria-pressed={tab === key}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${tab === key ? "bg-orange-600 text-white" : "text-slate-700 hover:bg-slate-100"}`}
    >
      {label}
    </button>
  );
  return (
    <>
      <div className="-mx-4 mb-6 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter guides by topic">
        {btn("ALL", "All guides")}
        {tabs.map((t) => btn(t.pillar, t.label))}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((g) => (
          <Link
            key={g.id}
            href={g.href}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgb(2_30_57/0.3)]"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-navy-950">
              {g.image ? (
                <Image src={g.image.url} alt={g.image.alt} fill sizes="(min-width: 1024px) 290px, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
              ) : (
                <div aria-hidden className="absolute inset-0">
                  <div className="bg-grid absolute inset-0 opacity-60" />
                  <div className="absolute -right-20 -top-20 h-60 w-60 bg-[radial-gradient(closest-side,rgb(234_88_12/0.45),transparent)]" />
                  <Image src="/brand/plantorelocate-emblem.svg" alt="" width={70} height={58} className="absolute left-1/2 top-1/2 w-16 -translate-x-1/2 -translate-y-1/2 opacity-90" />
                </div>
              )}
              <span className="absolute bottom-3 left-3 rounded-md bg-orange-600 px-2 py-0.5 text-xs font-semibold text-white">{g.pillarLabel}</span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <div className="font-display font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{g.title}</div>
              {g.date && (
                <div className="mt-auto flex items-center gap-1.5 pt-3 text-xs text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {g.date}
                </div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
