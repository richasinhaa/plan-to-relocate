import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LeadCta } from "@/components/lead-cta";
import { ChecklistOffer } from "@/components/checklist-offer";
import { magnetInfoFor } from "@/lib/magnet-info";
import { CalculatorCta } from "@/components/calculator-cta";
import { SeriesBadge, SeriesNav } from "@/components/article/series-nav";
import { seriesPositions, topicPosition } from "@/lib/clusters";
import { ArticleCard, Container, Disclaimer, LinkCard } from "@/components/ui";
import { Prose } from "@/components/prose";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { authorPhotos } from "@/lib/author-photo";
import { AuthorBox, Byline, CheckedPanel, Faqs, SourcesList, StaleNotice } from "@/components/article/parts";
import { dueDate, isOverdue } from "@/lib/freshness";
import { CommentForm, LikeButton, PinterestSave, ShareButtons } from "@/components/article/engage";
import { pinPath, pinterestSaveUrl } from "@/lib/pin-links";
import { infographicFor, infographicPath } from "@/lib/infographics";
import { InfographicFigure } from "@/components/article/infographic";
import { guideCountry } from "@/lib/guide-country";
import { ArticleTracker } from "@/components/article/tracker";
import { AdminArticleStats } from "@/components/article/admin-stats";
import { currentUser } from "@/lib/auth";
import { CommercialDisclosure } from "@/components/services";
import { partnerSlugs } from "@/components/prose";
import { MapPin, MessageCircle } from "lucide-react";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/db";
import { articleInclude, notFoundOrRedirect, relatedArticles } from "@/lib/data";
import { linkPlaces, placeTargets } from "@/lib/place-links";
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
    socialTitle: a.title,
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

/** Markdown to plain text for structured data: drops link targets, emphasis and list marks. */
function plainText(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default async function ArticlePage({ params }: Props) {
  const { pillar, slug } = await params;
  const d = await load(pillar, slug);
  if (!d) return notFoundOrRedirect(`/${pillar}/${slug}/`);
  const a = d.article;
  const path = `/${pillar}/${slug}/`;
  const toc = headingsFromMarkdown(a.body);
  const words = a.body.split(/\s+/).length;
  const linkedPartners = [...partnerSlugs(a.body), ...[...a.body.matchAll(/\]\(\/go\/([a-z0-9-]+)\/?\)/g)].map((m) => m[1])];
  // Independent lookups, all at once rather than one after another.
  const [places, positions, topic, related, likeCount, comments, commercial, staff, photos] = await Promise.all([
    placeTargets(),
    seriesPositions(`${pillar}/${slug}`),
    topicPosition(`${pillar}/${slug}`),
    relatedArticles(a),
    prisma.articleLike.count({ where: { articleId: a.id } }),
    prisma.comment.findMany({ where: { articleId: a.id, status: "APPROVED" }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, body: true, createdAt: true, reply: true } }),
    linkedPartners.length
      ? prisma.serviceProvider.count({ where: { slug: { in: linkedPartners }, published: true, OR: [{ affiliateUrl: { not: null } }, { sponsored: true }] } })
      : 0,
    currentUser().catch(() => null),
    authorPhotos([a.author, a.reviewer]).catch(() => ({}) as Record<string, { url: string; alt: string }>),
  ]);
  // The editor gets a box of their own when it's a named person other than the author.
  const editor = a.reviewer && !a.reviewer.isTeam && a.reviewer.slug !== a.author?.slug ? a.reviewer : null;
  const [first, second] = splitBody(linkPlaces(a.body, places));
  const faqs = (Array.isArray(a.faqs) ? a.faqs : []) as { q: string; a: string }[];
  const updated = a.lastSubstantiveAt ?? a.publishedAt;
  const due = dueDate(a.reviewBy, a.figures);

  // The live journeys this guide is part of, for structured data.
  const journeys = positions.filter((x) => x.hub);
  const url = absoluteUrl(path);
  // Pinterest: a tall 2:3 pin with the guide's photo, category and title; the pin description is the meta description.
  const pinImage = absoluteUrl(pinPath(pillar, slug));
  const photoCountry = guideCountry(`${pillar}/${slug}`);
  const pinDescription = a.metaDescription ?? a.title;
  const pinSave = pinterestSaveUrl(url, pinImage, pinDescription);
  const ig = infographicFor(a.pillar, slug);
  const igImage = ig ? absoluteUrl(infographicPath(pillar, slug)) : undefined;
  const infographic = ig ? (
    <InfographicFigure ig={ig} imageUrl={igImage} pinUrl={igImage ? pinterestSaveUrl(url, igImage, `${ig.title}: ${pinDescription}`) : undefined} className="my-10" />
  ) : null;

  const country = a.countries.length === 1 ? a.countries[0] : undefined;
  const city = a.cities.length === 1 ? a.cities[0] : undefined;
  const magnet = magnetInfoFor(`${a.title} ${a.metaDescription ?? ""}`);
  const placeName = city?.name ?? country?.name;

  return (
    <Container>
      <Breadcrumbs items={[{ name: d.info.title, path: `/${pillar}/` }, { name: a.title, path }]} />
      <article className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          {staff ? <AdminArticleStats articleId={a.id} /> : <ArticleTracker articleId={a.id} />}
          {a.isNews && a.publishedAt && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <Link href="/news/" className="rounded-full bg-orange-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white hover:bg-orange-700">News</Link>
              <time dateTime={a.publishedAt.toISOString()} className="font-semibold text-slate-600">
                {a.publishedAt.toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" })}
              </time>
            </div>
          )}
          <h1 className="text-[2.4rem] font-bold leading-[1.05] tracking-tight sm:text-[3.4rem]">{a.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
            <Byline author={a.author} reviewer={a.reviewer} updated={updated} minutes={readingMinutes(a.body)} checkedAt={a.factCheckedAt} />
            <a href="#comments" className="inline-flex items-center gap-1.5 hover:text-navy-900">
              <MessageCircle className="h-4 w-4" /> {comments.length ? `${comments.length} comment${comments.length === 1 ? "" : "s"}` : "Comments"}
            </a>
            <a href="#share" className="hover:text-navy-900">Share</a>
          </div>

          {/* The photo comes straight after the title, so readers arriving from a Google Discover card see the picture they tapped. */}
          {a.featuredImage && (
            <figure className="relative mt-6 sm:mt-8">
              <Image
                data-pin-media={pinImage}
                data-pin-description={pinDescription}
                src={a.featuredImage.url}
                alt={a.featuredImage.alt}
                width={a.featuredImage.width}
                height={a.featuredImage.height}
                priority
                sizes="(min-width: 1024px) 760px, 100vw"
                className="aspect-[16/9] w-full rounded-3xl object-cover shadow-[0_24px_60px_-30px_rgb(2_30_57/0.5)]"
              />
              {photoCountry && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-sm font-bold uppercase tracking-wider text-navy-900 shadow-lg sm:left-4 sm:top-4">
                  <MapPin className="h-4 w-4 text-orange-600" aria-hidden /> {photoCountry}
                </span>
              )}
              <PinterestSave
                href={pinSave}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#E60023] py-1.5 pl-1.5 pr-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#ad081b] sm:right-4 sm:top-4"
              />
              {a.featuredImage.credit && <figcaption className="mt-2 text-xs text-slate-500">Image: {a.featuredImage.credit}</figcaption>}
            </figure>
          )}

          {isOverdue(due) && <StaleNotice checkedAt={a.factCheckedAt ?? updated} />}
          <SeriesBadge pillar={pillar} slug={slug} />

          {a.summary && (
            <div className="mt-8 rounded-3xl border border-amber-200/70 bg-linear-to-br from-orange-50 to-white p-6 sm:p-7">
              <div className="font-semibold">Key takeaways</div>
              <Prose markdown={a.summary} className="mt-2 !text-base" />
            </div>
          )}

          {commercial > 0 && <CommercialDisclosure className="mt-6" />}
          <AdSlot position="article-top" path={path} disabled={a.adsDisabled} />
          <Prose markdown={first} className="mt-8" />
          {/* The guide's infographic sits at its middle, between the two halves of the body. */}
          {infographic}
          {second && (
            <>
              <ChecklistOffer compact magnet={magnet} to={country?.slug} city={city?.name} className="my-10"
                headline={placeName ? `Moving to ${placeName}? Get the ${magnet.title}` : undefined} />
              <AdSlot position="article-mid" path={path} disabled={a.adsDisabled} />
              <Prose markdown={second} />
            </>
          )}

          <SeriesNav pillar={pillar} slug={slug} className="mt-10" />
          <CalculatorCta pillar={a.pillar} className="mt-10" />
          <Faqs faqs={faqs} />
          <CheckedPanel sources={a.sources} checkedAt={a.factCheckedAt} reviewBy={due} updated={updated} />
          <SourcesList sources={a.sources} />
          {a.author && <AuthorBox author={a.author} photo={photos[a.author.id]} />}
          {editor && <AuthorBox author={editor} photo={photos[editor.id]} label="About the editor" className="mt-4" />}
          <Disclaimer>
            {a.hasImmigrationInfo
              ? "Immigration rules change often. This is a summary for general information: always check the official government source linked above before making plans."
              : "General information only. Not financial, tax, legal or immigration advice."}
          </Disclaimer>

          <ChecklistOffer magnet={magnet} to={country?.slug} city={city?.name} className="mt-10"
            headline={placeName ? `Planning your move to ${placeName}? Take the ${magnet.title} with you` : undefined} />

          <LeadCta className="mt-10" to={a.countries.length === 1 ? a.countries[0].slug : undefined} toName={a.countries.length === 1 ? a.countries[0].name : undefined} />

          <section id="share" aria-label="Share this guide" className="mt-10 scroll-mt-24 rounded-3xl border border-slate-200/80 bg-slate-50/70 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold text-navy-900">Was this guide useful?</p>
              <LikeButton articleId={a.id} initialCount={likeCount} />
            </div>
            <p className="mt-4 text-sm text-slate-600">Share it with someone planning a move:</p>
            <div className="mt-2">
              <ShareButtons url={url} title={a.title} pinterest={pinSave} />
            </div>
          </section>

          <AdSlot position="article-end" path={path} disabled={a.adsDisabled} />

          <section id="comments" aria-labelledby="comments-title" className="mt-12 scroll-mt-24">
            <h2 id="comments-title" className="text-2xl font-bold">
              {comments.length ? `Comments (${comments.length})` : "Questions and comments"}
            </h2>
            {comments.length === 0 && <p className="mt-2 text-slate-600">No comments yet. Ask a question or share what happened when you made this move.</p>}
            {comments.length > 0 && (
              <ol className="mt-5 space-y-4">
                {comments.map((c) => (
                  <li key={c.id} className="rounded-3xl border border-slate-200/80 bg-white p-5">
                    <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
                      <span className="font-semibold text-navy-900">{c.name}</span>
                      <time dateTime={c.createdAt.toISOString()} className="text-slate-500">{formatDate(c.createdAt)}</time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-slate-800">{c.body}</p>
                    {c.reply && (
                      <div className="mt-4 rounded-2xl border-l-4 border-orange-400 bg-orange-50/60 p-4 text-sm">
                        <div className="font-semibold text-navy-900">PlanToRelocate replied</div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{c.reply}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-6">
              <CommentForm articleId={a.id} />
            </div>
            <p className="mt-3 text-xs text-slate-500">Comments share readers&apos; own experiences and are not checked like our guides. They are not legal, tax or immigration advice.</p>
          </section>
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

      {faqs.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plainText(f.a) } })),
          }}
        />
      )}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          // News stories are NewsArticle, which Google uses for Top stories and Discover's news cards.
          "@type": a.isNews ? "NewsArticle" : "Article",
          headline: a.title,
          // Google asks for 16:9, 4:3 and 1:1 versions, at least 1200 px wide where the photo allows (Discover and Top stories).
          image: a.featuredImage ? ["16x9", "4x3", "1x1"].map((r) => absoluteUrl(`${a.featuredImage!.url}?w=1200&ar=${r}`)) : undefined,
          description: a.metaDescription ?? undefined,
          keywords: a.keyword ? [a.keyword.keyword, ...a.keyword.secondary].join(", ") : undefined,
          articleSection: d.info.title,
          inLanguage: "en-US",
          about:
            a.countries.length + a.cities.length
              ? [...a.countries.map((c) => ({ "@type": "Country", name: c.name })), ...a.cities.map((c) => ({ "@type": "City", name: c.name }))]
              : undefined,
          datePublished: a.publishedAt?.toISOString(),
          dateModified: (updated ?? a.updatedAt).toISOString(),
          mainEntityOfPage: absoluteUrl(path),
          commentCount: comments.length,
          author: a.author ? { "@type": a.author.isTeam ? "Organization" : "Person", name: a.author.name, url: absoluteUrl(`/authors/${a.author.slug}/`) } : undefined,
          editor: editor ? { "@type": "Person", name: editor.name, jobTitle: editor.role, url: absoluteUrl(`/authors/${editor.slug}/`), ...(photos[editor.id] ? { image: absoluteUrl(photos[editor.id].url) } : {}) } : undefined,
          citation: a.sources.length ? a.sources.map((s) => s.url) : undefined,
          publisher: { "@type": "Organization", name: "PlanToRelocate", logo: { "@type": "ImageObject", url: absoluteUrl("/android-chrome-512x512.png") } },
          isPartOf: [
            ...journeys.map((j) => ({ "@type": "CollectionPage", name: j.name, url: absoluteUrl(`/guides/${j.slug}/`) })),
            ...(topic ? [{ "@type": "CollectionPage", name: `${d.info.title}: ${topic.group}`, url: absoluteUrl(`/${topic.pillar}/`) }] : []),
          ],
        }}
      />
    </Container>
  );
}
