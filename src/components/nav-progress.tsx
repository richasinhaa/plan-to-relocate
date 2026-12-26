"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

/** Fire `window.dispatchEvent(new CustomEvent(NAV_EVENT, { detail: href }))` before a router.push. */
export const NAV_EVENT = "ptr:navigate";

const norm = (path: string, search: string) => (path.endsWith("/") ? path : `${path}/`) + (search && search !== "?" ? search : "");

/**
 * A thin bar at the top that appears the moment a reader taps an internal link and disappears when the
 * new page arrives, with a small spinner if the page takes more than a moment. Unlike a loading.tsx skeleton it adds no Suspense boundary, so missing pages still
 * answer with a real 404 status.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = norm(pathname, search ? `?${search}` : "");
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = (next: string) => {
      setTarget(next);
      clearTimeout(timer);
      timer = setTimeout(() => setTarget(null), 10000); // never leave it stuck (e.g. after a redirect)
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/go/")) return;
      const next = norm(url.pathname, url.search);
      if (next === norm(location.pathname, location.search)) return;
      start(next);
    };
    // Back and forward buttons: the address has already changed, the page hasn't yet.
    const onPop = () => start(norm(location.pathname, location.search));
    // Code that navigates without a link (the in-page back button) announces it.
    const onNav = (e: Event) => {
      const href = (e as CustomEvent<string>).detail;
      if (typeof href !== "string") return;
      const url = new URL(href, location.href);
      start(norm(url.pathname, url.search));
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener(NAV_EVENT, onNav);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(NAV_EVENT, onNav);
      clearTimeout(timer);
    };
  }, []);

  const active = target !== null && target !== current;
  return (
    <>
      <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 transition-opacity duration-300 ${active ? "opacity-100" : "opacity-0"}`}>
        <div className={`h-full rounded-r-full bg-gradient-to-r from-orange-500 to-orange-400 shadow-[0_0_10px_rgb(249_115_22/0.8)] ${active ? "animate-nav-progress" : "w-0"}`} />
      </div>
      {active && (
        <div role="status" aria-live="polite" className="nav-pill pointer-events-none fixed left-1/2 top-[5.25rem] z-[60] -translate-x-1/2 sm:top-24">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-slate-200">
            <Loader2 className="h-5 w-5 animate-spin text-orange-500" aria-hidden />
            <span className="sr-only">Loading</span>
          </span>
        </div>
      )}
    </>
  );
}
