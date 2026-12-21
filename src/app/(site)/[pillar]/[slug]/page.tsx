import Image from "next/image";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, Container, Disclaimer, LinkCard } from "@/components/ui";
import { Prose } from "@/components/prose";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { AuthorBox, Byline, Faqs, SourcesList } from "@/components/article/parts";
import { prisma } from "@/lib/db";
import { articleInclude, notFoundOrRedirect } from "@/lib/data";
import { headingsFromMarkdown, readingMinutes } from "@/lib/markdown";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, pillarBySlug, pillarInfo } from "@/lib/site";

type Props = { params: Promise<{ pillar: string; slug: string }> };

async function load(pillarSlug: string, slug: string) {
  const info = pillarBySlug(pillarSlug);
  if (!info) return null;
  const article = await prisma.article.findUnique({
    where: { pillar_slug: { pillar: info.pillar, slug } },
    include: articleInclude,
  });
  if (!article || article.status !== "PUBLISHED") return null;
  return { info, article };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pillar, slug } = await params;
  const d = await load(pillar, slug);
  if (!d) return {};
  const a = d.article;
  return pageMetadata({
    title: a.metaTitle || a.title,
    description: a.metaDescription,
    path: `/${pillar}/${slug}/`,
    noindex: a.noindex,
    type: "article",
    publishedTime: a.publishedAt,
    modifiedTime: a.lastSubstantiveAt,
    image: a.featuredImage,
  });
}

/** Split the body at the H2 nearest the middle so an ad can sit between sections. */
function splitBody(body: string): [string, string] {
  const lines = body.split("\n");
  const h2 = lines.map((l, i) => (l.startsWith("## ") ? i : -1)).filter((i) => i > 0);
  if (h2.length < 3) return [body, ""];
  const mid = h2[Math.floor(h2.length / 2)];
  return [lines.slice(0, mid).join("\n"), lines.slice(mid).join("\n")];
}

export default async function ArticlePage({ params }: Props) {
  const { pillar, slug } = await params;
  const d = await load(pillar, slug);
  if (!d) return notFoundOrRedirect(`/${pillar}/${slug}/`);
  const a = d.article;
  const path = `/${pillar}/${slug}/`;
  const toc = headingsFromMarkdown(a.body);
  const words = a.body.split(/\s+/).length;
  const [first, second] = splitBody(a.body);
  const faqs = (Array.isArray(a.faqs) ? a.faqs : []) as { q: string; a: string }[];
  const updated = a.lastSubstantiveAt ?? a.publishedAt;

  const related = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: a.id },
      OR: [
        { cities: { some: { slug: { in: a.cities.map((c) => c.slug) } } } },
        { countries: { some: { slug: { in: a.countries.map((c) => c.slug) } } } },
        { pillar: a.pillar },
      ],
    },
    take: 3,
    orderBy: { publishedAt: "desc" },
    select: { id: true, slug: true, pillar: true, title: true, metaDescription: true, featuredImage: { select: { url: true, alt: true, width: true, height: true } } },
  });

  return (
    <Container>
      <Breadcrumbs items={[{ name: d.info.title, path: `/${pillar}/` }, { name: a.title, path }]} />
      <article className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <h1 className="text-[2.4rem] font-bold leading-[1.05] tracking-tight sm:text-[3.4rem]">{a.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
            <Byline author={a.author} reviewer={a.reviewer} updated={updated} minutes={readingMinutes(a.body)} />
          </div>

          {a.featuredImage && (
            <figure className="mt-8">
              <Image
                src={a.featuredImage.url}
                alt={a.featuredImage.alt}
                width={a.featuredImage.width}
                height={a.featuredImage.height}
                priority
                sizes="(min-width: 1024px) 760px, 100vw"
                className="aspect-[16/9] w-full rounded-3xl object-cover shadow-[0_24px_60px_-30px_rgb(2_30_57/0.5)]"
              />
              {a.featuredImage.credit && <figcaption className="mt-2 text-xs text-slate-500">Image: {a.featuredImage.credit}</figcaption>}
            </figure>
          )}

          {a.summary && (
            <div className="mt-8 rounded-3xl border border-amber-200/70 bg-linear-to-br from-orange-50 to-white p-6 sm:p-7">
              <div className="font-semibold">Key takeaways</div>
              <Prose markdown={a.summary} className="mt-2 !text-base" />
            </div>
          )}

          <AdSlot position="article-top" path={path} disabled={a.adsDisabled} />
          <Prose markdown={first} className="mt-8" />
          {second && (
            <>
              <AdSlot position="article-mid" path={path} disabled={a.adsDisabled} />
              <Prose markdown={second} />
            </>
          )}

          <Faqs faqs={faqs} />
          <SourcesList sources={a.sources} />
          {a.author && <AuthorBox author={a.author} />}
          <Disclaimer>
            {a.hasImmigrationInfo
              ? "Immigration rules change often. This is a summary for general information: always check the official government source linked above before making plans."
              : "General information only. Not financial, tax, legal or immigration advice."}
          </Disclaimer>
          <AdSlot position="article-end" path={path} disabled={a.adsDisabled} />
        </div>

        {words > 1200 && toc.length > 2 && (
          <aside className="hidden lg:block">
            <nav aria-label="Contents" className="sticky top-24 rounded-3xl border border-slate-200/80 bg-white p-5 text-sm">
              <div className="mb-2 font-semibold">Contents</div>
              <ul className="space-y-1.5">
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-slate-600 hover:text-navy-900">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}
      </article>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-2xl font-bold">Keep planning</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <ArticleCard key={r.id} href={`/${pillarInfo(r.pillar).slug}/${r.slug}/`} title={r.title} eyebrow={pillarInfo(r.pillar).short} image={r.featuredImage}>
                {r.metaDescription}
              </ArticleCard>
            ))}
          </div>
        </section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          image: a.featuredImage ? [absoluteUrl(a.featuredImage.url)] : undefined,
          description: a.metaDescription ?? undefined,
          datePublished: a.publishedAt?.toISOString(),
          dateModified: (updated ?? a.updatedAt).toISOString(),
          mainEntityOfPage: absoluteUrl(path),
          author: a.author ? { "@type": "Person", name: a.author.name, url: absoluteUrl(`/authors/${a.author.slug}/`) } : undefined,
          publisher: { "@type": "Organization", name: "PlanToRelocate", logo: { "@type": "ImageObject", url: absoluteUrl("/android-chrome-512x512.png") } },
        }}
      />
    </Container>
  );
}
