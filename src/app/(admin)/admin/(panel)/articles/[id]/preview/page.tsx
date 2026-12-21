import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prose } from "@/components/prose";
import { StatusPill } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { readingMinutes } from "@/lib/markdown";

export const metadata = { robots: { index: false, follow: false } };

/** How a draft will look to readers. Links to pages that aren't live yet show as plain text, as they will on the site. */
export default async function PreviewArticle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await prisma.article.findUnique({
    where: { id },
    include: { sources: true, featuredImage: { select: { url: true, alt: true, width: true, height: true, credit: true } } },
  });
  if (!a) notFound();
  const faqs = (Array.isArray(a.faqs) ? a.faqs : []) as { q: string; a: string }[];
  const words = a.body.split(/\s+/).filter(Boolean).length;
  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-slate-100 p-3 text-sm">
        <StatusPill status={a.status} /> Preview · {words.toLocaleString("en-GB")} words · {readingMinutes(a.body)} min read
        <Link href={`/admin/articles/${a.id}/`} className="ml-auto font-semibold underline">Back to editor</Link>
      </div>
      <h1 className="text-[2.1rem] font-bold leading-tight tracking-tight">{a.title}</h1>
      {a.featuredImage ? (
        <Image src={a.featuredImage.url} alt={a.featuredImage.alt} width={a.featuredImage.width} height={a.featuredImage.height} className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover" />
      ) : (
        <div className="mt-6 flex aspect-[16/9] items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-sm text-slate-500">Featured image goes here</div>
      )}
      {a.summary && (
        <div className="mt-8 rounded-2xl border border-mist-200 bg-mist-50 p-5">
          <div className="font-semibold">Key takeaways</div>
          <Prose markdown={a.summary} className="mt-2 !text-base" />
        </div>
      )}
      <Prose markdown={a.body} className="mt-8" />
      {faqs.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          {faqs.map((f) => (
            <div key={f.q} className="mt-5">
              <h3 className="font-semibold">{f.q}</h3>
              <p className="mt-1 text-slate-700">{f.a}</p>
            </div>
          ))}
        </section>
      )}
      <section className="mt-12 border-t border-slate-200 pt-6 text-sm">
        <h2 className="font-semibold">Sources</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {a.sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noopener" className="underline">{s.title}</a>, {s.publisher} ({s.sourceType === "OFFICIAL" ? "official" : "estimate"}, accessed {formatDate(s.accessedOn)})
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
