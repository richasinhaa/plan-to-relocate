import Link from "next/link";
import type { Author, Source } from "@prisma/client";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/format";

const SOURCE_LABEL = { OFFICIAL: "Official", THIRD_PARTY: "Estimate", OWN_RESEARCH: "Own research" } as const;
const SOURCE_TONE = { OFFICIAL: "official", THIRD_PARTY: "estimate", OWN_RESEARCH: "own" } as const;

export function SourcesList({ sources }: { sources: Source[] }) {
  if (!sources.length) return null;
  return (
    <section className="mt-12 rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6" aria-labelledby="sources">
      <h2 id="sources" className="text-lg font-bold">Sources</h2>
      <ol className="mt-3 space-y-3 text-sm">
        {sources.map((s) => (
          <li key={s.id} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
            <Badge tone={SOURCE_TONE[s.sourceType]}>{SOURCE_LABEL[s.sourceType]}</Badge>
            <div>
              <a href={s.url} target="_blank" rel="noopener" className="font-medium text-navy-900 underline underline-offset-2 hover:text-orange-700">
                {s.title}
              </a>
              <span className="text-slate-500"> · {s.publisher} · accessed {formatDate(s.accessedOn)}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Byline({ author, reviewer, updated, minutes }: { author: Author | null; reviewer: Author | null; updated: Date | null; minutes?: number }) {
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
          Reviewed by{" "}
          <Link href={`/authors/${reviewer.slug}/`} className="font-medium text-navy-900 hover:underline">
            {reviewer.name}
          </Link>
        </span>
      )}
      {updated && <Badge>Last updated {formatDate(updated)}</Badge>}
      {minutes ? <span>{minutes} min read</span> : null}
    </>
  );
}

export function AuthorBox({ author }: { author: Author }) {
  return (
    <section className="mt-8 rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">About the author</div>
      <Link href={`/authors/${author.slug}/`} className="mt-1 block text-lg font-semibold text-navy-900 hover:underline">
        {author.name}
      </Link>
      <div className="text-sm text-slate-600">{author.role}</div>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">{author.bio}</p>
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
