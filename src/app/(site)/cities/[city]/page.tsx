import { Approx } from "@/components/currency";
import type { Metadata } from "next";
import Link from "next/link";
import { LeadCta } from "@/components/lead-cta";
import { ChecklistOffer } from "@/components/checklist-offer";
import { JourneyCallout } from "@/components/journey-callout";
import { magnetInfo } from "@/lib/magnet-info";
import { PLANNER } from "@/lib/magnets";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ArticleCard, Badge, Card, Container, Notice, PageHeader, PrimaryButton } from "@/components/ui";
import { Prose } from "@/components/prose";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { prisma } from "@/lib/db";
import { dataPageReady, latestArticles, notFoundOrRedirect, verifiedFigures } from "@/lib/data";
import { CITY_GUIDE_SECTIONS, asGuide, asSnapshot } from "@/lib/guide";
import { formatDate, formatMoney } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, pillarInfo } from "@/lib/site";

type Props = { params: Promise<{ city: string }> };

async function load(slug: string) {
  const city = await prisma.city.findUnique({ where: { slug }, include: { country: true } });
  return city && city.status === "PUBLISHED" ? city : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const c = await load(city);
  if (!c) return {};
  return pageMetadata({
    title: c.metaTitle || `Living in ${c.name}: city guide for newcomers`,
    description: c.metaDescription || `What it's like to live in ${c.name}, ${c.country.name}: neighbourhoods, getting around, climate and living costs.`,
    path: `/cities/${c.slug}/`,
  });
}

export default async function CityPage({ params }: Props) {
  const { city } = await params;
  const c = await load(city);
  if (!c) return notFoundOrRedirect(`/cities/${city}/`);
  const path = `/cities/${c.slug}/`;
  const guide = asGuide(c.guide);
  const snapshot = asSnapshot(c.snapshot);
  const [figures, articles, comparisons] = await Promise.all([
    verifiedFigures({ cityId: c.id }),
    latestArticles(6, { citySlug: c.slug }),
    prisma.comparison.findMany({
      where: { status: "PUBLISHED", OR: [{ cityAId: c.id }, { cityBId: c.id }] },
      include: { cityA: true, cityB: true },
    }),
  ]);
  const ready = c.dataPagePublished && dataPageReady(figures);
  const sections = CITY_GUIDE_SECTIONS.filter((s) => guide[s.key]?.trim());

  return (
    <Container>
      <Breadcrumbs
        items={[
          { name: "Destinations", path: "/countries/" },
          { name: c.country.name, path: `/countries/${c.country.slug}/` },
          { name: c.name, path },
        ]}
      />
      <PageHeader
        title={`Living in ${c.name}`}
        meta={
          <>
            <Badge>{c.country.name}</Badge>
            <Badge>Currency: {c.country.currencyCode}</Badge>
            <Badge>Time zone: {c.timeZone}</Badge>
            {c.lastSubstantiveAt && <span>Last updated {formatDate(c.lastSubstantiveAt)}</span>}
          </>
        }
      />
      <JourneyCallout country={c.country.slug} place={c.name} className="mb-8" />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {sections.length === 0 ? (
            <Notice title="This guide is being researched">
              We publish city guides once every section has been researched and checked. In the meantime, use the tools on this page to plan with
              your own numbers.
            </Notice>
          ) : (
            sections.map((s, i) => (
              <section key={s.key} className="mb-10">
                <h2 className="mb-3 text-2xl font-bold">{s.title}</h2>
                <Prose markdown={guide[s.key]} />
                {i === 1 && <AdSlot position="guide-mid" path={path} />}
              </section>
            ))
          )}

          <section className="mt-10">
            <h2 className="mb-3 text-2xl font-bold">Cost of living in {c.name}</h2>
            {ready ? (
              <Card>
                <ul className="divide-y divide-slate-100">
                  {figures.slice(0, 6).map((f) => (
                    <li key={f.id} className="flex items-baseline justify-between gap-4 py-2.5">
                      <span className="text-slate-700">{f.definition.label}</span>
                      <span className="tabular text-right font-semibold">{formatMoney(Number(f.value), f.currencyCode)}<Approx value={Number(f.value)} currency={f.currencyCode} className="block text-xs font-normal text-slate-500" /></span>
                    </li>
                  ))}
                </ul>
                <Link href={`${path}cost-of-living/`} className="mt-4 inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline">
                  See all {figures.length} sourced figures <ArrowRight className="h-4 w-4" />
                </Link>
              </Card>
            ) : (
              <Notice title="Cost data coming soon">
                We only publish a city&apos;s cost-of-living page once enough figures have been verified against their sources.
              </Notice>
            )}
          </section>

          {articles.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-4 text-2xl font-bold">Guides about {c.name}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {articles.map((a) => (
                  <ArticleCard key={a.id} href={`/${pillarInfo(a.pillar).slug}/${a.slug}/`} title={a.title} eyebrow={pillarInfo(a.pillar).short} image={a.featuredImage}>
                    {a.metaDescription}
                  </ArticleCard>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <Card>
            <div className="font-semibold">Can you afford {c.name}?</div>
            <p className="mt-1 text-sm text-slate-600">Check a salary against rent and monthly costs.</p>
            <PrimaryButton href={`/tools/salary-living-expense-calculator/?city=${c.slug}`} className="mt-4 w-full">
              Check my budget
            </PrimaryButton>
          </Card>
          <Card>
            <div className="font-semibold">Plan the move</div>
            <p className="mt-1 text-sm text-slate-600">Add up flights, deposit, first rent and an emergency fund.</p>
            <Link href="/tools/relocation-budget-planner/" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:underline">
              Relocation budget planner <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
          {comparisons.length > 0 && (
            <Card>
              <div className="font-semibold">Compare {c.name}</div>
              <ul className="mt-2 space-y-1.5 text-sm">
                {comparisons.map((x) => (
                  <li key={x.id}>
                    <Link href={`/compare/${x.slug}/`} className="text-navy-900 hover:text-orange-700">
                      {x.cityA.name} vs {x.cityB.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {Object.keys(snapshot).length > 0 && (
            <Card>
              <div className="font-semibold">Snapshot</div>
              <dl className="mt-2 space-y-1.5 text-sm">
                {Object.entries(snapshot).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
        </aside>
      </div>

      <ChecklistOffer magnet={magnetInfo(PLANNER)} to={c.country.slug} city={c.name} className="mt-12"
        headline={`Moving to ${c.name}? Get the Relocation Planner`} />

      <LeadCta className="mt-8" to={c.country.slug} toName={c.name} />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: `Living in ${c.name}`,
          mainEntityOfPage: absoluteUrl(path),
          dateModified: (c.lastSubstantiveAt ?? c.updatedAt).toISOString(),
          about: { "@type": "City", name: c.name, containedInPlace: { "@type": "Country", name: c.country.name } },
        }}
      />
    </Container>
  );
}
