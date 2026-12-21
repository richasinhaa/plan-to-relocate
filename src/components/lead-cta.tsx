import Link from "next/link";
import { ArrowRight, LifeBuoy } from "lucide-react";
import { SERVICE_COUNTRIES } from "@/lib/services";

/** Card pointing readers to the "get help with your move" form. Server component, cache-safe. */
export function LeadCta({ to, toName, className = "" }: { to?: string; toName?: string; className?: string }) {
  const place = SERVICE_COUNTRIES.find((c) => c.name === toName)?.inName ?? toName;
  const href = `/get-relocation-help/${to ? `?to=${encodeURIComponent(to)}` : ""}`;
  return (
    <aside className={`rounded-3xl border border-navy-900/10 bg-linear-to-br from-navy-900 to-navy-950 p-6 text-white sm:p-7 ${className}`}>
      <div className="flex items-start gap-4">
        <LifeBuoy className="mt-1 h-6 w-6 shrink-0 text-orange-400" />
        <div>
          <p className="text-lg font-semibold">Planning a move{place ? ` to ${place}` : ""}?</p>
          <p className="mt-1 text-sm text-slate-300">
            Tell us what you need, from movers and health insurance to a rental or a registered immigration adviser. We reply by email, and only put you in touch with providers if you ask us to.
          </p>
          <Link href={href} className="mt-4 inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600">
            Get free help with your move <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
