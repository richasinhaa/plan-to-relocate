"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import clsx from "clsx";
import type { NavMenu } from "./nav-types";

export function HeaderNav({ menus }: { menus: NavMenu[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Close menus when the route changes (adjust state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(null);
    setDrawer(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        setDrawer(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:h-16 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="PlanToRelocate home">
          <Image src="/brand/plantorelocate-wordmark-compact.svg" alt="PlanToRelocate" width={172} height={24} priority className="h-6 w-auto sm:h-7" />
        </Link>

        <nav ref={navRef} aria-label="Main" className="ml-4 hidden flex-1 lg:block">
          <ul className="flex items-center gap-1">
            {menus.map((m) => (
              <li key={m.label} className="relative" onMouseEnter={() => setOpen(m.label)} onMouseLeave={() => setOpen(null)}>
                <button
                  type="button"
                  aria-expanded={open === m.label}
                  onClick={() => setOpen(open === m.label ? null : m.label)}
                  className={clsx(
                    "flex items-center gap-1 rounded-lg px-3 py-2 text-[0.95rem] font-medium text-navy-900 hover:bg-slate-100",
                    open === m.label && "bg-slate-100",
                  )}
                >
                  {m.label}
                  <ChevronDown aria-hidden className="h-4 w-4 text-slate-500" />
                </button>
                {open === m.label && (
                  <div className="absolute left-0 top-full pt-2">
                    <div className="flex w-max max-w-[44rem] gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5">
                      {m.columns.map((c) => (
                        <div key={c.heading} className="min-w-44">
                          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{c.heading}</div>
                          <ul className="space-y-1.5">
                            {c.links.map((l) => (
                              <li key={l.href}>
                                <Link href={l.href} className="block text-[0.95rem] text-navy-900 hover:text-orange-700">
                                  {l.label}
                                  {l.note && <span className="block text-xs text-slate-500">{l.note}</span>}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/search/" aria-label="Search" className="rounded-lg p-2 text-navy-900 hover:bg-slate-100">
            <Search className="h-5 w-5" />
          </Link>
          <Link
            href="/tools/city-comparison/"
            className="hidden rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 sm:inline-flex"
          >
            Compare cities
          </Link>
          <button type="button" aria-label="Open menu" onClick={() => setDrawer(true)} className="rounded-lg p-2 text-navy-900 hover:bg-slate-100 lg:hidden">
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-navy-900/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <Image src="/brand/plantorelocate-wordmark-compact.svg" alt="PlanToRelocate" width={150} height={21} className="h-5 w-auto" />
              <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="rounded-lg p-2 hover:bg-slate-100">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {menus.map((m) => (
                <details key={m.label} className="border-b border-slate-100 py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-base font-semibold text-navy-900">
                    {m.label}
                    <ChevronDown aria-hidden className="h-4 w-4 text-slate-500" />
                  </summary>
                  <div className="space-y-4 pb-3">
                    {m.columns.map((c) => (
                      <div key={c.heading}>
                        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{c.heading}</div>
                        <ul>
                          {c.links.map((l) => (
                            <li key={l.href}>
                              <Link href={l.href} className="block py-1.5 text-navy-900">
                                {l.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </details>
              ))}
            </div>
            <div className="border-t border-slate-200 p-4">
              <Link href="/tools/city-comparison/" className="flex w-full justify-center rounded-xl bg-orange-600 px-4 py-3 font-bold text-white">
                Compare cities
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
