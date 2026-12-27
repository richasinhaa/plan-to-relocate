"use client";

import { CurrencyPicker } from "@/components/currency";
import { Logo } from "./logo";
import { BackButton } from "./back-button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ClipboardCheck, FileDown, Mail, Menu, Search, UserRound, X } from "lucide-react";
import clsx from "clsx";
import type { NavLink, NavMenu } from "./nav-types";

export function HeaderNav({ menus, about = [], legal = [], signedIn = false }: { menus: NavMenu[]; about?: NavLink[]; legal?: NavLink[]; signedIn?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const hasJourneys = menus.some((m) => m.href === "/guides/");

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

  // Hover opens at once and closes after a short pause, so the pointer can cross the gap between a button and its panel.
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverOpen = (label: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(label);
  };
  const hoverClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 220);
  };

  // Keep the open dropdown inside the window: measure it and slide it left or right if it would be cut off.
  const panelRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    el.style.transform = "";
    const r = el.getBoundingClientRect();
    const margin = 12;
    const vw = document.documentElement.clientWidth;
    let dx = 0;
    if (r.right > vw - margin) dx = vw - margin - r.right;
    if (r.left + dx < margin) dx = margin - r.left;
    setShift(dx);
  }, [open]);

  return (
    <header data-print-hide className="sticky top-0 isolate z-40 px-3 pt-3 sm:px-4">
      <div className="relative mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-full border border-slate-200/70 bg-white/[0.97] pl-3 pr-1.5 shadow-[0_8px_30px_-12px_rgb(2_30_57/0.25)] sm:h-16 sm:gap-4 sm:pl-5 sm:pr-2">
        <BackButton className="-ml-1.5 -mr-1 xl:hidden" />
        <Link href="/" className="min-w-0 shrink" aria-label="PlanToRelocate home">
          <Logo priority />
        </Link>

        <nav ref={navRef} aria-label="Main" className="ml-2 hidden min-w-0 flex-1 xl:block">
          <ul className="flex items-center">
            {menus.map((m) => {
              // Menus with three or more columns open as a full-width panel under the whole bar (a mega menu), so they
              // can never run off the screen; small menus open under their own button.
              const mega = m.wide || m.columns.length >= 3;
              const isOpen = open === m.label;
              return (
              <li key={m.label} className={mega ? "static" : "relative"} onMouseEnter={() => hoverOpen(m.label)} onMouseLeave={hoverClose}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : m.label)}
                  className={clsx(
                    "flex items-center gap-0.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.94rem] font-medium text-navy-900 transition hover:bg-slate-100 2xl:px-3.5",
                    isOpen && "bg-slate-100",
                  )}
                >
                  {m.label}
                  <ChevronDown aria-hidden className={clsx("h-4 w-4 text-slate-500 transition", isOpen && "rotate-180")} />
                </button>
                {/* Always rendered (hidden when closed) so the links are in the page for search engines. */}
                <div
                  ref={isOpen && !mega ? panelRef : undefined}
                  style={isOpen && !mega ? { transform: `translateX(${shift}px)` } : undefined}
                  className={clsx("absolute top-full z-50 pt-3", mega ? "inset-x-0" : "left-0", !isOpen && "hidden")}
                >
                  <div
                    className={clsx(
                      "overflow-y-auto overscroll-contain rounded-3xl border border-slate-200/80 bg-white shadow-[0_24px_60px_-20px_rgb(2_30_57/0.35)]",
                      "max-h-[calc(100dvh-6.5rem)]",
                      mega ? "grid gap-x-10 gap-y-7 p-7" : "flex w-max max-w-[44rem] gap-8 p-6",
                    )}
                    style={mega ? { gridTemplateColumns: `repeat(${Math.min(m.columns.length, 4)}, minmax(0, 1fr))` } : undefined}
                  >
                    {m.columns.map((c) => (
                      <div key={c.heading} className={mega ? "min-w-0" : "min-w-44"}>
                        <div className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{c.heading}</div>
                        <ul className="space-y-1.5">
                          {c.links.map((l) => (
                            <li key={l.href}>
                              <Link href={l.href} className="block rounded-md text-[0.95rem] leading-snug text-navy-900 hover:text-orange-700">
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
              </li>
              );
            })}
            <li>
              <Link
                href="/contact/"
                className={clsx(
                  "flex items-center whitespace-nowrap rounded-full px-2.5 py-2 text-[0.94rem] font-medium text-navy-900 transition hover:bg-slate-100 2xl:px-3.5",
                  pathname === "/contact/" && "bg-slate-100",
                )}
              >
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-2">
          <div className="hidden xl:block">
            <CurrencyPicker compact className="rounded-full border-transparent bg-transparent px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-100" />
          </div>
          <Link href="/search/" aria-label="Search" className={`rounded-full text-navy-900 transition hover:bg-slate-100 ${signedIn ? "hidden p-2 min-[400px]:inline-flex sm:p-2.5" : "p-2.5"}`}>
            <Search className="h-5 w-5" />
          </Link>
          {signedIn ? (
            <Link href="/account/" aria-label="My account: your saved plan and results" title="My account" className="relative rounded-full p-2 text-navy-900 transition hover:bg-slate-100 sm:p-2.5">
              <UserRound className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white sm:right-2 sm:top-2" aria-hidden />
            </Link>
          ) : (
            <Link href="/account/" className="hidden whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-slate-100 xl:inline-flex">
              Sign in
            </Link>
          )}
          <Link
            href={hasJourneys ? "/guides/" : "/tools/city-comparison/"}
            className="hidden whitespace-nowrap rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 sm:inline-flex"
          >
            {hasJourneys ? "Find your journey" : "Compare cities"}
          </Link>
          <button type="button" aria-label="Open menu" onClick={() => setDrawer(true)} className="rounded-full p-2 text-navy-900 hover:bg-slate-100 xl:hidden">
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <Logo size="sm" />
              <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="rounded-lg p-2 hover:bg-slate-100">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
              <form action="/search/" method="get" role="search" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3">
                <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                <label htmlFor="drawer-search" className="sr-only">Search guides</label>
                <input id="drawer-search" name="q" type="search" minLength={2} maxLength={100} placeholder="Search guides and costs" className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-slate-400" />
              </form>

              <Link href="/account/" className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 px-3.5 py-3 active:bg-orange-50">
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white">
                  <UserRound className="h-5 w-5" aria-hidden />
                  {signedIn && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-navy-900">{signedIn ? "My account" : "Sign in or create an account"}</span>
                  <span className="block text-xs text-slate-500">{signedIn ? "Your saved plan, quiz and visa results" : "Save your plan and results on every device"}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              </Link>

              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-3.5 py-2">
                <span className="text-sm font-semibold text-navy-900">Show prices in</span>
                <CurrencyPicker className="w-40 rounded-xl px-3 py-2 text-sm" />
              </div>

              {/* The things people come back for, one tap away. */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { href: "/my-move-plan/", label: "My move plan", icon: ClipboardCheck },
                  { href: "/free-checklists/", label: "Checklists", icon: FileDown },
                  { href: "/contact/", label: "Contact us", icon: Mail },
                ].map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 px-1 py-3 text-center text-[13px] font-semibold leading-tight text-navy-900 active:bg-orange-50">
                    <Icon className="h-5 w-5 text-orange-600" aria-hidden />
                    {label}
                  </Link>
                ))}
              </div>

              <div className="mt-2">
                {menus.map((m) => {
                  const hasOverview = m.columns.some((c) => c.links.some((l) => l.href === m.href));
                  return (
                    <details key={m.label} className="group border-b border-slate-100">
                      <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-base font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
                        {m.label}
                        <ChevronDown aria-hidden className="h-4 w-4 text-slate-500 transition group-open:rotate-180" />
                      </summary>
                      <div className="space-y-4 pb-4">
                        {!hasOverview && (
                          <Link href={m.href} className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700">
                            All {m.label.toLowerCase()} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </Link>
                        )}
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
                  );
                })}
              </div>

              {about.length > 0 && (
                <details className="group border-b border-slate-100">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-base font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
                    About us
                    <ChevronDown aria-hidden className="h-4 w-4 text-slate-500 transition group-open:rotate-180" />
                  </summary>
                  <ul className="grid grid-cols-2 gap-x-4 pb-4">
                    {about.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="block py-1.5 text-navy-900">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {legal.length > 0 && (
                <nav aria-label="Legal" className="mt-4 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                  <span className="font-semibold uppercase tracking-wide">Legal:</span>
                  {legal.map((l, i) => (
                    <span key={l.href}>
                      <Link href={l.href} className="hover:text-navy-900">
                        {l.label}
                      </Link>
                      {i < legal.length - 1 && <span aria-hidden> ·</span>}
                    </span>
                  ))}
                </nav>
              )}
            </div>
            <div className="border-t border-slate-200 p-4">
              <Link href={hasJourneys ? "/guides/" : "/tools/city-comparison/"} className="flex w-full justify-center rounded-full bg-orange-600 px-4 py-3.5 font-bold text-white">
                {hasJourneys ? "Find your journey" : "Compare cities"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
