"use client";

import { ChevronLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { NAV_EVENT } from "@/components/nav-progress";

const KEY = "ptr-trail";

const read = (): string[] => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};

/** One level up: /relocation/moving-to-x/ → /relocation/, /relocation/ → /. */
const parent = (path: string) => {
  const parts = path.split("/").filter(Boolean);
  return parts.length > 1 ? `/${parts.slice(0, -1).join("/")}/` : "/";
};

/**
 * Back arrow for phones and tablets, where the browser's own back button is hidden while scrolling or missing in
 * in-app browsers. Goes back to the previous page on this site; when the visitor arrived straight on this page
 * (from Google or a shared link), it goes one level up instead of leaving the site.
 */
export function BackButton({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  // The pages visited on this site in this tab; going back to the previous one drops the last.
  useEffect(() => {
    const trail = read();
    if (trail.at(-2) === pathname) trail.pop();
    else if (trail.at(-1) !== pathname) trail.push(pathname);
    sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-30)));
  }, [pathname]);

  if (pathname === "/") return null;
  return (
    <button
      type="button"
      aria-label="Go back"
      onClick={() => {
        if (read().length > 1) return router.back();
        window.dispatchEvent(new CustomEvent(NAV_EVENT, { detail: parent(pathname) }));
        router.push(parent(pathname));
      }}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-navy-900 transition hover:bg-slate-100 active:bg-slate-200 ${className}`}
    >
      <ChevronLeft className="h-6 w-6" aria-hidden />
    </button>
  );
}
