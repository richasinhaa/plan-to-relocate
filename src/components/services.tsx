import Link from "next/link";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { categoryLabel, providerRel, type PublicProvider } from "@/lib/services";
import { formatDate } from "@/lib/format";

export function ProviderBadge({ p }: { p: Pick<PublicProvider, "affiliateUrl" | "sponsored"> }) {
  if (p.sponsored) return <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">Sponsored</span>;
  if (p.affiliateUrl) return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">Affiliate link</span>;
  return null;
}

export function ProviderCard({ p, compact }: { p: PublicProvider; compact?: boolean }) {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{categoryLabel(p.category)}</span>
        <ProviderBadge p={p} />
      </div>
      <div className="mt-1.5 text-lg font-semibold text-navy-900">{p.name}</div>
      <p className="mt-1.5 text-sm text-slate-700">{p.summary}</p>
      {!compact && p.verification && (
        <p className="mt-3 flex gap-1.5 text-xs text-slate-600">
          <BadgeCheck className="mt-px h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            {p.verification}
            {p.verifiedOn ? ` (checked ${formatDate(p.verifiedOn)})` : ""}
          </span>
        </p>
      )}
      <div className="mt-auto pt-4">
        <a
          href={`/go/${p.slug}/`}
          target="_blank"
          rel={providerRel(p)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-navy-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-navy-700"
        >
          Visit {p.name} <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

/** Short disclosure shown wherever commercial links appear (FTC and Google expect it near the links). */
export function CommercialDisclosure({ className }: { className?: string }) {
  return (
    <p className={`rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 ${className ?? ""}`}>
      Some links on this page are affiliate or sponsored links. If you use them, we may earn a commission at no extra cost to you. It never changes
      what our guides say. <Link href="/how-we-make-money/" className="underline">How we make money</Link>.
    </p>
  );
}
