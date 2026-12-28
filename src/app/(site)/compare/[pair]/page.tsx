import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, PageHeader, PrimaryButton } from "@/components/ui";
import { Prose } from "@/components/prose";
import { SourcesList } from "@/components/article/parts";
import { JsonLd } from "@/components/json-ld";
import { prisma } from "@/lib/db";
import { latestRates, notFoundOrRedirect } from "@/lib/data";
import { CompareTable } from "@/components/compare-table";
import { cityFigures } from "@/lib/tools/city-options";
import { Faqs } from "@/components/article/parts";
import { comparisonFaqs, faqJsonLd } from "@/lib/data-faqs";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ pair: string }> };
const SECTIONS = [
  { key: "cost", title: "Cost of living" },
  { key: "housing", title: "Housing" },
  { key: "lifestyle", title: "Lifestyle" },
  { key: "career", title: "Work and career" },
] as const;

async function load(slug: string) {
  const c = await prisma.comparison.findUnique({ where: { slug }, include: { cityA: true, cityB: true, sources: true } });
  return c && c.status === "PUBLISHED" ? c : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pair } = await params;
  const c = await load(pair);
  if (!c) return {};
  return pageMetadata({
    title: c.metaTitle || `${c.cityA.name} vs ${c.cityB.name}: cost of living and lifestyle compared`,
    description: c.metaDescription || `Compare ${c.cityA.name} and ${c.cityB.name}: living costs, housing, lifestyle and work.`,
    path: `/compare/${c.slug}/`,
  });
}

export default async function ComparisonPage({ params }: Props) {
  const { pair } = await params;
  const c = await load(pair);
  if (!c) {
    // Reverse order → canonical pair (Phase 3 §2.1).
    const [x, y] = pair.split("-vs-");
    if (x && y) {
      const reverse = await prisma.comparison.findUnique({ where: { slug: `${y}-vs-${x}` } });
      if (reverse?.status === "PUBLISHED") {
        const { permanentRedirect } = await import("next/navigation");
        permanentRedirect(`/compare/${reverse.slug}/`);
      }
    }
    return notFoundOrRedirect(`/compare/${pair}/`);
  }
  const path = `/compare/${c.slug}/`;
  const sections = (c.sections ?? {}) as Record<string, string>;
  const [figs, rates] = await Promise.all([cityFigures([c.cityA.slug, c.cityB.slug]), latestRates()]);
  const fa = figs.find((x) => x.slug === c.cityA.slug);
  const fb = figs.find((x) => x.slug === c.cityB.slug);
  const faqs = fa && fb ? comparisonFaqs(fa, fb, rates) : [];
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Compare", path: "/compare/" }, { name: `${c.cityA.name} vs ${c.cityB.name}`, path }]} />
      <PageHeader
        title={`${c.cityA.name} vs ${c.cityB.name}`}
        meta={c.lastSubstantiveAt ? <span>Last updated {formatDate(c.lastSubstantiveAt)}</span> : undefined}
      >
        <PrimaryButton href={`/tools/city-comparison/?a=${c.cityA.slug}&b=${c.cityB.slug}`} className="mt-6">
          Compare prices side by side
        </PrimaryButton>
      </PageHeader>
      <div className="max-w-3xl">
        {c.verdict && (
          <div className="mb-10 rounded-2xl border border-mist-200 bg-mist-50 p-5 sm:p-6">
            <div className="font-semibold">The short answer</div>
            <Prose markdown={c.verdict} className="mt-2 !text-base" />
          </div>
        )}
        {fa && fb && <CompareTable a={fa} b={fb} rates={rates} />}
        {SECTIONS.filter((s) => sections[s.key]?.trim()).map((s) => (
          <section key={s.key} className="mb-10">
            <h2 className="mb-3 text-2xl font-bold">{s.title}</h2>
            <Prose markdown={sections[s.key]} />
          </section>
        ))}
        <Faqs faqs={faqs} />
        <SourcesList sources={c.sources} />
        <Disclaimer>General information only. Not financial, tax, legal or immigration advice.</Disclaimer>
      </div>
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: `${c.cityA.name} vs ${c.cityB.name}`,
          description: c.metaDescription ?? undefined,
          mainEntityOfPage: absoluteUrl(path),
          datePublished: c.createdAt.toISOString(),
          dateModified: (c.lastSubstantiveAt ?? c.updatedAt).toISOString(),
          inLanguage: "en-US",
          about: [{ "@type": "City", name: c.cityA.name }, { "@type": "City", name: c.cityB.name }],
          author: { "@type": "Organization", name: "PlanToRelocate", url: absoluteUrl("/about/") },
          publisher: { "@type": "Organization", name: "PlanToRelocate", logo: { "@type": "ImageObject", url: absoluteUrl("/android-chrome-512x512.png") } },
          citation: c.sources.length ? c.sources.map((s) => s.url) : undefined,
        }}
      />
    </Container>
  );
}
