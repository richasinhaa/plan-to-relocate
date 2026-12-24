import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, Route } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, Container, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { ReadMore } from "@/components/read-more";
import { AdSlot } from "@/components/ads";
import { JsonLd } from "@/components/json-ld";
import { prisma } from "@/lib/db";
import { notFoundOrRedirect } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, pillarBySlug } from "@/lib/site";
import { getTopic, liveJourneys, refOf, topicArticles } from "@/lib/clusters";
import { journeyShort } from "@/lib/journey-label";

type Props = { params: Promise<{ pillar: string }>; searchParams: Promise<{ page?: string }> };

async function load(slug: string) {
  const info = pillarBySlug(slug);
  if (!info) return null;
  const hub = await prisma.pillarHub.findUnique({ where: { pillar: info.pillar } });
  if (!hub?.published) return null;
  // No empty categories: a section with no published articles is a 404.
  const count = await prisma.article.count({ where: { pillar: info.pillar, status: "PUBLISHED" } });
  if (count === 0) return null;
  return { info, hub };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pillar } = await params;
  const d = await load(pillar);
  if (!d) return {};
  return pageMetadata({ title: d.hub.metaTitle || d.hub.title, description: d.hub.metaDescription || d.info.description, path: `/${pillar}/` });
}

/** A section page is a topic series: its guides in groups, in reading order, whatever the country. */
export default async function PillarPage({ params, searchParams }: Props) {
  const { pillar } = await params;
  const d = await load(pillar);
  if (!d) return notFoundOrRedirect(`/${pillar}/`);
  // The old paged list is now one page of series.
  if ((await searchParams).page !== undefined) permanentRedirect(`/${pillar}/`);
  const topic = getTopic(pillar);
  const groups = topic ? await topicArticles(topic) : [];
  // Anything published in this section but not yet placed in a group still gets listed.
  const placed = new Set(groups.flatMap((g) => g.articles.map((a) => a.ref)));
  const rest = (
    await prisma.article.findMany({
      where: { pillar: d.info.pillar, status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
    })
  ).filter((a) => !placed.has(refOf(a)));
  const total = placed.size + rest.length;
  const journeys = (await liveJourneys()).filter((j) => j.kind === "destination");
  const path = `/${pillar}/`;

  return (
    <Container>
      <Breadcrumbs items={[{ name: d.info.title, path }]} />
      <div className="text-xs font-bold uppercase tracking-[0.14em] text-orange-700">
        Topic series · {total} guides{groups.length > 1 ? ` in ${groups.length} series` : ""}
      </div>
      <PageHeader title={d.hub.title} />
      {d.hub.intro && <ReadMore className="mb-8 max-w-3xl"><Prose markdown={d.hub.intro} /></ReadMore>}

      {groups.length > 1 && (
        <nav aria-label="Series in this topic" className="mb-10 flex flex-wrap gap-2">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 transition hover:border-orange-300 hover:text-orange-700">
              {g.name} <span className="text-slate-400">{g.articles.length}</span>
            </a>
          ))}
        </nav>
      )}

      <div className="space-y-14">
        {groups.map((g, i) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-28">
            <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-slate-200 pb-3">
              <h2 id={`${g.id}-h`} className="text-xl font-bold text-navy-950 sm:text-2xl">{g.name}</h2>
              <span className="shrink-0 text-sm text-slate-500">{g.articles.length} guide{g.articles.length === 1 ? "" : "s"}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.articles.map((a) => (
                <ArticleCard key={a.ref} href={a.href} title={a.title} image={a.featuredImage}>
                  {a.metaDescription}
                </ArticleCard>
              ))}
            </div>
            {i === 0 && groups.length > 1 && <AdSlot position="hub-mid" path={path} />}
          </section>
        ))}
        {rest.length > 0 && (
          <section aria-labelledby="more-h">
            <h2 id="more-h" className="mb-4 border-b border-slate-200 pb-3 text-xl font-bold text-navy-950 sm:text-2xl">More {d.info.short.toLowerCase()} guides</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((a) => (
                <ArticleCard key={a.id} href={`/${pillar}/${a.slug}/`} title={a.title} image={a.featuredImage}>
                  {a.metaDescription}
                </ArticleCard>
              ))}
            </div>
          </section>
        )}
      </div>

      {journeys.length > 0 && (
        <aside className="mt-16 rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-orange-300">
            <Route className="h-4 w-4" aria-hidden /> Moving to one country?
          </div>
          <p className="mt-2 max-w-2xl text-lg font-semibold">Country journeys put these guides in order, from deciding to settling in, alongside everything else that country needs.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {journeys.map((j) => (
              <Link key={j.slug} href={`/guides/${j.slug}/`} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold transition hover:bg-white/20">
                {journeyShort(j.name)} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ))}
          </div>
        </aside>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: d.hub.title,
          url: absoluteUrl(path),
          hasPart: groups.map((g) => ({
            "@type": "ItemList",
            name: g.name,
            url: absoluteUrl(`${path}#${g.id}`),
            itemListElement: g.articles.map((a, k) => ({ "@type": "ListItem", position: k + 1, url: absoluteUrl(a.href), name: a.title })),
          })),
        }}
      />
    </Container>
  );
}
