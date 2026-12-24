import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container } from "@/components/ui";
import { Prose } from "@/components/prose";
import { JsonLd } from "@/components/json-ld";
import { LeadCta } from "@/components/lead-cta";
import { ChecklistOffer } from "@/components/checklist-offer";
import { magnetInfoFor } from "@/lib/magnet-info";
import { FOLDED, MIN_ARTICLES_FOR_CLUSTER, clusterArticles, getCluster, liveClusters } from "@/lib/clusters";
import { pageMetadata } from "@/lib/seo";
import { stageHelp } from "@/lib/journey-help";
import { StepHelp } from "@/components/step-help";
import { ReadMore } from "@/components/read-more";
import { JourneyCourseForm } from "@/components/plan/email-forms";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ cluster: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCluster((await params).cluster);
  if (!c) return {};
  return pageMetadata({ title: c.metaTitle, description: c.metaDescription, path: `/guides/${c.slug}/` });
}

const shortDate = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d) : null);

export default async function ClusterHub({ params }: Props) {
  const slug = (await params).cluster;
  // Series that became topic series now live on their section page.
  if (FOLDED[slug]) permanentRedirect(FOLDED[slug]);
  const c = getCluster(slug);
  if (!c) notFound();
  const stages = await clusterArticles(c);
  const own = stages.reduce((n, s) => n + s.articles.length, 0);
  if (own < MIN_ARTICLES_FOR_CLUSTER) notFound();
  const all = [...new Map(stages.flatMap((s) => [...s.articles, ...s.general]).map((a) => [a.ref, a])).values()];
  const total = all.length;
  const label = c.kind === "destination" ? "Country journey" : "Journey";
  const others = (await liveClusters()).filter((x) => x.slug !== c.slug);
  const path = `/guides/${c.slug}/`;
  const helps = await Promise.all(stages.map((st) => stageHelp(c, c.stages.find((x) => x.name === st.name)?.help)));

  return (
    <Container>
      <Breadcrumbs items={[{ name: "Journeys", path: "/guides/" }, { name: c.name, path }]} />
      <div className="max-w-3xl">
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">{label} · {stages.length} stages · {total} guides</div>
        <h1 className="mt-2 text-[2.3rem] font-bold leading-[1.06] tracking-tight text-navy-950 sm:text-5xl">{c.h1}</h1>
        <ReadMore className="mt-5"><Prose markdown={c.intro} /></ReadMore>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href="#step-1" className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white transition hover:bg-orange-700">
            Start at the beginning <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <span className="text-sm text-slate-600">Or jump to the stage you&apos;re at: every guide stands on its own.</span>
        </div>
      </div>

      {/* The journey at a glance: jump to any step */}
      <ol className="mt-6 grid grid-cols-2 gap-2 sm:mt-8 lg:grid-cols-4" aria-label="Stages of this journey">
        {stages.map((st, si) => (
          <li key={st.name}>
            <a href={`#step-${si + 1}`} className="group flex h-full items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 transition hover:border-orange-200 sm:gap-3 sm:p-3">
              <span className="flex h-7 w-7 shrink-0 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white group-hover:bg-orange-600">{si + 1}</span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-navy-900">{st.name}</span>
                <span className="block text-xs text-slate-500">{st.articles.length + st.general.length} guide{st.articles.length + st.general.length === 1 ? "" : "s"}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-10">
          {stages.map((s, si) => (
            <section key={s.name} id={`step-${si + 1}`} aria-labelledby={`stage-${si}`} className="scroll-mt-28">
              <h2 id={`stage-${si}`} className="flex items-center gap-3 text-xl font-bold text-navy-950 sm:text-2xl">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-600 text-base text-white">{si + 1}</span>
                <span><span className="block text-xs font-bold uppercase tracking-[0.14em] text-orange-700">Stage {si + 1}</span>{s.name}</span>
              </h2>
              {s.articles.length > 0 && <ul className="mt-4 space-y-3">
                {s.articles.map((a) => {
                  return (
                    <li key={a.ref}>
                      <Link href={a.href} className="group flex gap-4 rounded-2xl border border-slate-200/80 bg-white p-3 transition hover:border-slate-300 hover:shadow-[0_14px_34px_-18px_rgb(2_30_57/0.3)] sm:p-4">
                        <div className="relative hidden aspect-[4/3] w-32 shrink-0 overflow-hidden rounded-xl bg-navy-900 sm:block">
                          {a.featuredImage ? (
                            <Image src={a.featuredImage.url} alt={a.featuredImage.alt} fill sizes="128px" className="object-cover" />
                          ) : (
                            <span aria-hidden className="font-display absolute inset-0 flex items-center justify-center text-3xl font-bold text-white/30">{si + 1}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display font-semibold leading-snug text-navy-900 group-hover:text-orange-700">{a.title}</div>
                          {a.metaDescription && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{a.metaDescription}</p>}
                          {shortDate(a.lastSubstantiveAt ?? a.publishedAt) && <div className="mt-1.5 text-xs text-slate-500">Updated {shortDate(a.lastSubstantiveAt ?? a.publishedAt)}</div>}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>}
              {s.general.length > 0 && (
                <div className={`rounded-2xl border border-dashed border-slate-300 bg-white/60 p-4 ${s.articles.length ? "mt-3" : "mt-4"}`}>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">{s.articles.length ? "Also useful at this stage, wherever you move" : "Guides for this stage, wherever you move"}</div>
                  <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                    {s.general.map((a) => (
                      <li key={a.ref}>
                        <Link href={a.href} className="text-sm font-medium leading-snug text-navy-800 hover:text-orange-700 hover:underline">{a.title}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {helps[si].length > 0 && <StepHelp links={helps[si]} className="mt-4" />}
            </section>
          ))}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-5">
            <JourneyCourseForm journey={c.slug} name={c.name} steps={stages.length} />
          </div>
          <Link href="/my-move-plan/" className="block rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-slate-300">
            <span className="block font-semibold text-navy-900">Build your own move plan</span>
            <span className="mt-1 block text-sm text-slate-600">Four questions turn this journey into a dated to-do list for your move, with a guide for each task.</span>
          </Link>
          {c.links.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="font-semibold text-navy-900">Useful for this journey</div>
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
              <div className="font-semibold text-navy-900">Other journeys</div>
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

      <ChecklistOffer magnet={magnetInfoFor(c.name)} className="mt-14" />
      <LeadCta className="mt-8" />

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
            itemListElement: all.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(a.href), name: a.title })),
          },
        }}
      />
    </Container>
  );
}
