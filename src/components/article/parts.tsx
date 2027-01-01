import Link from "next/link";
import { AlertTriangle, BadgeCheck, ChevronDown } from "lucide-react";
import type { Author, Source } from "@prisma/client";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/format";

const SOURCE_LABEL = { OFFICIAL: "Official", THIRD_PARTY: "Third-party", OWN_RESEARCH: "Own research" } as const;
const SOURCE_TONE = { OFFICIAL: "official", THIRD_PARTY: "estimate", OWN_RESEARCH: "own" } as const;

export function SourcesList({ sources, plain = false }: { sources: Source[]; plain?: boolean }) {
  if (!sources.length) return null;
  return (
    <details className="group mt-12 rounded-3xl border border-slate-200/80 bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
        <h2 id="sources" className="text-lg font-bold">
          Sources <span className="text-sm font-semibold text-slate-400">({sources.length})</span>
        </h2>
        <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden />
      </summary>
      <ol className="space-y-3 px-5 pb-5 text-sm sm:px-6 sm:pb-6">
        {sources.map((s) => (
          <li key={s.id} className="flex flex-col items-start gap-1 sm:flex-row sm:gap-3">
            <Badge tone={SOURCE_TONE[s.sourceType]}>{SOURCE_LABEL[s.sourceType]}</Badge>
            <div>
              {plain ? (
                <span className="font-medium text-navy-900">{s.title}</span>
              ) : (
                <a href={s.url} target="_blank" rel="noopener" className="font-medium text-navy-900 underline underline-offset-2 hover:text-orange-700">
                  {s.title}
                </a>
              )}
              <span className="text-slate-500"> · {s.publisher} · accessed {formatDate(s.accessedOn)}</span>
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}

export function Byline({ author, reviewer, updated, minutes, checkedAt }: { author: Author | null; reviewer: Author | null; updated: Date | null; minutes?: number; checkedAt?: Date | null }) {
  return (
    <>
      {author && (
        <span>
          By{" "}
          <Link href={`/authors/${author.slug}/`} className="font-medium text-navy-900 hover:underline">
            {author.name}
          </Link>
        </span>
      )}
      {reviewer && reviewer.slug !== author?.slug && (
        <span>
          Edited by{" "}
          <Link href={`/authors/${reviewer.slug}/`} className="font-medium text-navy-900 hover:underline">
            {reviewer.name}
          </Link>
        </span>
      )}
      {updated && <Badge>Last updated {formatDate(updated)}</Badge>}
      {checkedAt && (
        <a href="#how-checked" className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline">
          <BadgeCheck className="h-4 w-4" aria-hidden /> Fact-checked {formatDate(checkedAt)}
        </a>
      )}
      {minutes ? <span>{minutes} min read</span> : null}
    </>
  );
}

export function AuthorBox({ author, photo, label = "About the author", className = "mt-8" }: { author: Author; photo?: { url: string; alt: string } | null; label?: string; className?: string }) {
  return (
    <section className={`${className} flex gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6`}>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${photo.url}?w=160&ar=1x1`} alt={author.name} width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover" />
      )}
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
        <Link href={`/authors/${author.slug}/`} className="mt-1 block text-lg font-semibold text-navy-900 hover:underline">
          {author.name}
        </Link>
        <div className="text-sm text-slate-600">{author.role}</div>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{author.bio}</p>
      </div>
    </section>
  );
}

export function Faqs({ faqs }: { faqs: { q: string; a: string }[] }) {
  if (!faqs.length) return null;
  return (
    <section className="mt-12" aria-labelledby="faqs">
      <h2 id="faqs" className="text-2xl font-bold">Frequently asked questions</h2>
      <div className="mt-4 divide-y divide-slate-200 rounded-3xl border border-slate-200/80 bg-white">
        {faqs.map((f) => (
          <details key={f.q} className="group p-5">
            <summary className="cursor-pointer list-none font-semibold text-navy-900">{f.q}</summary>
            <p className="mt-2 leading-relaxed text-slate-700">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** What a reader needs to judge the guide: when it was checked, against what, and when it is next reviewed. */
export function CheckedPanel({ sources, checkedAt, reviewBy, updated }: { sources: Source[]; checkedAt: Date | null; reviewBy: Date | null; updated: Date | null }) {
  if (!sources.length) return null;
  const official = sources.filter((s) => s.sourceType === "OFFICIAL").length;
  return (
    <section id="how-checked" aria-labelledby="how-checked-h" className="mt-12 scroll-mt-24 rounded-3xl border border-emerald-200/80 bg-emerald-50/50 p-5 sm:p-6">
      <h2 id="how-checked-h" className="flex items-center gap-2 text-lg font-bold">
        <BadgeCheck className="h-5 w-5 text-emerald-700" aria-hidden /> How we checked this guide
      </h2>
      <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
        <li>
          Built from {sources.length} source{sources.length === 1 ? "" : "s"}, {official} of them official (government, regulator, statistics or legal texts). Each is listed below with the date we opened it.
        </li>
        {checkedAt && <li>Every figure, date and rule was re-checked against its source on {formatDate(checkedAt)}, separately from the writing.</li>}
        {updated && <li>Last substantive update: {formatDate(updated)}.</li>}
        {reviewBy && <li>Next check due by {formatDate(reviewBy)}: the date the first figure here is expected to change, or sooner if a source changes.</li>}
      </ul>
      <p className="mt-3 text-sm text-slate-600">
        <Link href="/fact-checking-policy/" className="font-medium text-navy-800 underline">Our fact-checking policy</Link> ·{" "}
        <Link href="/corrections/" className="font-medium text-navy-800 underline">Corrections</Link> ·{" "}
        <Link href="/contact/" className="font-medium text-navy-800 underline">Report an error</Link>
      </p>
    </section>
  );
}

/**
 * Shown when an article has passed its check date and has not been re-checked yet: honest about possible changes,
 * and points readers to the dated official sources.
 */
export function StaleNotice({ checkedAt }: { checkedAt: Date | null }) {
  return (
    <div role="note" className="mt-5 flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
      <p>
        <strong>Some figures may have changed.</strong> {checkedAt ? `We last checked this guide on ${formatDate(checkedAt)}, and ` : ""}
        at least one fee, price or rule in it was due a re-check, which we have not finished yet. Before you act on a number,
        open its official source in the <a href="#sources" className="font-medium underline">source list</a>.
      </p>
    </div>
  );
}
