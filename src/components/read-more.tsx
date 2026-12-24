"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Folds long intro text on phones to a few lines with a "Read more" button, so the page's real content shows
 * sooner. The full text is always in the page (search engines and larger screens see all of it).
 */
export function ReadMore({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={className}>
      <div className={open ? "" : "max-sm:max-h-[9rem] max-sm:overflow-hidden max-sm:[mask-image:linear-gradient(to_bottom,black_45%,transparent)]"}>{children}</div>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-1 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-navy-900 shadow-sm sm:hidden">
          Read more <ChevronDown className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
