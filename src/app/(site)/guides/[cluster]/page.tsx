import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container } from "@/components/ui";
import { Prose } from "@/components/prose";
import { JsonLd } from "@/components/json-ld";
import { LeadCta } from "@/components/lead-cta";
import { MIN_ARTICLES_FOR_CLUSTER, clusterArticles, getCluster, liveClusters } from "@/lib/clusters";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ cluster: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCluster((await params).cluster);
  if (!c) return {};
  return pageMetadata({ title: c.metaTitle, description: c.metaDescription, path: `/guides/${c.slug}/` });
}

const shortDate = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d) : null);

export default async function ClusterHub({ params }: Props) {
  const c = getCluster((await params).cluster);
  if (!c) notFound();
  const stages = await clusterArticles(c);
  const total = stages.reduce((n, s) => n + s.articles.length, 0);
  if (total < MIN_ARTICLES_FOR_CLUSTER) notFound();
  const others = (await liveClusters()).filter((x) => x.slug !== c.slug);
  const path = `/guides/${c.slug}/`;
  const offsets = stages.map((_, i) => stages.slice(0, i).reduce((n, s) => n + s.articles.length, 0));

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Guide series", path: "/guides/" }, { name: c.name, path }]} />
      <div className="max-w-3xl">
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Guide series · {total} guides</div>
        <h1 className="mt-2 text-[2.3rem] font-bold leading-[1.06] tracking-tight text-navy-950 sm:text-5xl">{c.h1}</h1>
        <Prose markdown={c.intro} className="mt-5" />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-10">
          {stages.map((s, si) => (
            <section key={s.name} aria-labelledby={`stage-${s.name}`}>
              <h2 id={`stage-${s.name}`} className="text-xl font-bold text-navy-950 sm:text-2xl">{s.name}</h2>
              <ol className="mt-4 space-y-3">
                {s.articles.map((a, ai) => {
                  const step = offsets[si] + ai + 1;
                  return (
                    <li key={a.ref}>
                      <Link href={a.href} className="group flex gap-4 rounded-2xl border border-slate-200/80 bg-white p-3 transition hover:border-slate-300 hover:shadow-[0_14px_34px_-18px_rgb(2_30_57/0.3)] sm:p-4">
                        <div className="relative hidden aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-xl bg-navy-900 sm:block">
                          {a.featuredImage ? (
                            <Image src={a.featuredImage.url} alt={a.featuredImage.alt} fill sizes="128px" className="object-cover" />
                          ) : (
                            <span aria-hidden className="font-display absolute inset-0 flex items-center justify-center text-3xl font-bold text-white/30">{step}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-orange-700">Step {step}</div>
                          <div className="font-display mt-0.5 font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{a.title}</div>
                          {a.metaDescription && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{a.metaDescription}</p>}
                          {shortDate(a.lastSubstantiveAt ?? a.publishedAt) && <div className="mt-1.5 text-xs text-slate-500">Updated {shortDate(a.lastSubstantiveAt ?? a.publishedAt)}</div>}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>

        <aside className="space-y-6">
          {c.links.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="font-semibold text-navy-900">Useful for this series</div>
              <ul className="mt-3 space-y-2 text-sm">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex items-center gap-1 text-navy-700 hover:text-orange-700 hover:underline">
                      {l.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {others.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="font-semibold text-navy-900">Other guide series</div>
              <ul className="mt-3 space-y-2 text-sm">
                {others.map((o) => (
                  <li key={o.slug}>
                    <Link href={`/guides/${o.slug}/`} className="text-navy-700 hover:text-orange-700 hover:underline">{o.name}</Link> <span className="text-slate-400">· {o.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <LeadCta className="mt-14" />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: c.metaTitle,
          description: c.metaDescription,
          url: absoluteUrl(path),
          mainEntity: {
            "@type": "ItemList",
            itemListOrder: "https://schema.org/ItemListOrderAscending",
            itemListElement: stages.flatMap((s) => s.articles).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(a.href), name: a.title })),
          },
        }}
      />
    </Container>
  );
}
