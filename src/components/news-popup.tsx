"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

export type PopupNews = { id: string; href: string; title: string; country: string | null; when: string; image: { url: string; alt: string } | null };

const SEEN = "ptr-news-popup"; // when the panel was last shown or closed
const DAY = 86_400_000;

/**
 * The two newest news stories as small cards, sliding up 2 seconds after a visitor opens a page (not the homepage).
 * Kept small and easy to close (Google penalizes pop-ups that cover the page on phones), once a day,
 * and never alongside the story the visitor is already reading.
 */
export function NewsPopup({ items }: { items: PopupNews[] }) {
  const path = usePathname();
  const [show, setShow] = useState(false);
  const list = items.filter((n) => n.href !== path).slice(0, 2);

  useEffect(() => {
    // Not on the homepage (it has its own news box) or the news page; on the first other page a visitor opens.
    if (show || !list.length || path === "/" || path === "/news/") return;
    let last = 0;
    try { last = Number(localStorage.getItem(SEEN) ?? 0); } catch {}
    if (Date.now() - last < DAY) return;
    const t = setTimeout(() => {
      setShow(true);
      try { localStorage.setItem(SEEN, String(Date.now())); } catch {}
    }, 2000);
    return () => clearTimeout(t);
    // Once a day: the stored time stops it coming back on the next pages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShow(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [show]);

  if (!show || !list.length) return null;
  return (
    <aside
      aria-labelledby="news-popup-title"
      className="romi-pop fixed bottom-3 left-3 right-[5.5rem] z-40 rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3 shadow-[0_18px_50px_-12px_rgb(2_30_57/0.35)] sm:bottom-6 sm:left-6 sm:right-auto sm:w-[22rem] print:hidden"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div id="news-popup-title" className="flex items-center gap-2 text-sm font-bold text-navy-950">
          <span aria-hidden className="h-2 w-2 rounded-full bg-orange-600" />
          Latest relocation news
        </div>
        <div className="flex items-center gap-2">
          <Link href="/news/" onClick={() => setShow(false)} className="text-xs font-semibold text-navy-700 hover:text-orange-700">
            All news
          </Link>
          <button type="button" onClick={() => setShow(false)} aria-label="Close" className="-m-1 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-950">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
      <ul className="space-y-2">
        {list.map((n) => (
          <li key={n.id}>
            <Link href={n.href} onClick={() => setShow(false)} className="group flex gap-3">
              <div className="relative aspect-square w-12 shrink-0 sm:aspect-[4/3] sm:w-20 overflow-hidden rounded-lg bg-navy-950">
                {n.image && <Image src={n.image.url} alt={n.image.alt} fill sizes="(min-width: 640px) 80px, 48px" className="object-cover" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-wider">
                  {n.country && <span className="rounded-full bg-orange-600 px-1.5 py-px text-white">{n.country}</span>}
                  <span className="text-orange-700">{n.when}</span>
                </div>
                <div className="mt-0.5 text-[0.8rem] font-bold leading-snug sm:text-sm text-navy-950 group-hover:text-orange-700">{n.title}</div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
