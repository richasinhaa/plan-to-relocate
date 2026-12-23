import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { LeadCta } from "@/components/lead-cta";
import { ChecklistOffer } from "@/components/checklist-offer";
import { JourneyCallout } from "@/components/journey-callout";
import { magnetInfo } from "@/lib/magnet-info";
import { PLANNER } from "@/lib/magnets";

import { Badge, Card, Container, Disclaimer, LinkCard, Notice, PageHeader } from "@/components/ui";
import { Prose } from "@/components/prose";
import { prisma } from "@/lib/db";
import { latestArticles, notFoundOrRedirect } from "@/lib/data";
import { asLinks, asSnapshot } from "@/lib/guide";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { REGION_LABELS, pillarInfo } from "@/lib/site";

type Props = { params: Promise<{ country: string }> };

async function load(slug: string) {
  const c = await prisma.country.findUnique({
    where: { slug },
    include: { cities: { where: { status: "PUBLISHED" }, orderBy: { name: "asc" } } },
  });
  return c && c.status === "PUBLISHED" ? c : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const c = await load(country);
  if (!c) return {};
  return pageMetadata({
    title: c.metaTitle || `Moving to ${c.name}: country guide`,
    description: c.metaDescription || `Planning a move to ${c.name}: cities, living costs and official sources for visas and residency.`,
    path: `/countries/${c.slug}/`,
  });
}

export default async function CountryPage({ params }: Props) {
  const { country } = await params;
  const c = await load(country);
  if (!c) return notFoundOrRedirect(`/countries/${country}/`);
  const links = asLinks(c.officialLinks);
  const snapshot = asSnapshot(c.snapshot);
  const articles = await latestArticles(6, { countrySlug: c.slug });
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Destinations", path: "/countries/" }, { name: c.name, path: `/countries/${c.slug}/` }]} />
      <PageHeader
        title={c.name}
        meta={
          <>
            <Badge>{REGION_LABELS[c.region]}</Badge>
            <Badge>Currency: {c.currencyCode}</Badge>
            {c.lastSubstantiveAt && <span>Last updated {formatDate(c.lastSubstantiveAt)}</span>}
          </>
        }
      />
      <JourneyCallout country={c.slug} place={c.name} className="mb-8" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {c.overview ? (
            <Prose markdown={c.overview} />
          ) : (
            <Notice title="This guide is being researched">
              We publish country guides once they have been researched and checked. The official links on this page are the best place to start.
            </Notice>
          )}

          {c.cities.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-4 text-2xl font-bold">Cities in {c.name}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {c.cities.map((city) => (
                  <LinkCard key={city.slug} href={`/cities/${city.slug}/`} title={city.name}>
                    City guide and cost of living
                  </LinkCard>
                ))}
              </div>
            </section>
          )}

          {articles.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-4 text-2xl font-bold">Guides about {c.name}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {articles.map((a) => (
                  <LinkCard key={a.id} href={`/${pillarInfo(a.pillar).slug}/${a.slug}/`} title={a.title} eyebrow={pillarInfo(a.pillar).short}>
                    {a.metaDescription}
                  </LinkCard>
                ))}
              </div>
            </section>
          )}
          <ChecklistOffer magnet={magnetInfo(PLANNER)} to={c.slug} className="mt-10" headline={`Moving to ${c.name}? Get the free Relocation Planner`} />
          <LeadCta className="mt-8" to={c.slug} toName={c.name} />
          <Disclaimer>
            Visa and residency rules change often. Always check the official government website before making plans. General information only, not
            legal or immigration advice.
          </Disclaimer>
        </div>
        <aside className="space-y-4">
          {links.length > 0 && (
            <Card>
              <div className="font-semibold">Official sources</div>
              <ul className="mt-3 space-y-2 text-sm">
                {links.map((l) => (
                  <li key={l.url}>
                    <a href={l.url} target="_blank" rel="noopener" className="inline-flex items-start gap-1.5 text-navy-900 hover:text-orange-700">
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                      {l.label}
                    </a>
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
    </Container>
  );
}
