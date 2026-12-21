"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const norm = (path: string, search: string) => (path.endsWith("/") ? path : `${path}/`) + (search && search !== "?" ? search : "");

/**
 * A thin bar at the top that appears the moment a reader taps an internal link and disappears when the
 * new page arrives. Unlike a loading.tsx skeleton it adds no Suspense boundary, so missing pages still
 * answer with a real 404 status.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = norm(pathname, search ? `?${search}` : "");
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/go/")) return;
      const next = norm(url.pathname, url.search);
      if (next === norm(location.pathname, location.search)) return;
      setTarget(next);
      clearTimeout(timer);
      timer = setTimeout(() => setTarget(null), 10000); // never leave it stuck (e.g. after a redirect)
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(timer);
    };
  }, []);

  const active = target !== null && target !== current;
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] transition-opacity duration-300 ${active ? "opacity-100" : "opacity-0"}`}>
      <div className={`h-full bg-orange-500 shadow-[0_0_8px_rgb(249_115_22/0.7)] ${active ? "animate-nav-progress" : "w-0"}`} />
    </div>
  );
}
