import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, Notice, PageHeader, PrimaryButton } from "@/components/ui";
import { CostTable } from "@/components/cost-table";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { prisma } from "@/lib/db";
import { dataPageReady, notFoundOrRedirect, verifiedFigures } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ city: string }> };

async function load(slug: string) {
  const city = await prisma.city.findUnique({ where: { slug }, include: { country: true } });
  if (!city || city.status !== "PUBLISHED" || !city.dataPagePublished) return null;
  const figures = await verifiedFigures({ cityId: city.id });
  if (!dataPageReady(figures)) return null;
  return { city, figures };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const d = await load(city);
  if (!d) return {};
  return pageMetadata({
    title: `Cost of living in ${d.city.name}: sourced prices`,
    description: `Rent, transport, groceries, utilities and more in ${d.city.name}, with every figure sourced and dated.`,
    path: `/cities/${d.city.slug}/cost-of-living/`,
  });
}

export default async function CityCostPage({ params }: Props) {
  const { city } = await params;
  const d = await load(city);
  if (!d) return notFoundOrRedirect(`/cities/${city}/cost-of-living/`);
  const { city: c, figures } = d;
  const path = `/cities/${c.slug}/cost-of-living/`;
  const latest = figures.reduce((m, f) => (f.retrievedOn > m ? f.retrievedOn : m), figures[0].retrievedOn);
  return (
    <Container>
      <Breadcrumbs
        items={[
          { name: "Destinations", path: "/countries/" },
          { name: c.country.name, path: `/countries/${c.country.slug}/` },
          { name: c.name, path: `/cities/${c.slug}/` },
          { name: "Cost of living", path },
        ]}
      />
      <PageHeader
        title={`Cost of living in ${c.name}`}
        intro={`${figures.length} verified figures in ${c.country.currencyCode}. Each one shows its source, the period it describes and when we checked it.`}
        meta={<span>Data last checked {formatDate(latest)}</span>}
      >
        <PrimaryButton href={`/tools/salary-living-expense-calculator/?city=${c.slug}`} className="mt-6">
          Check a salary against these costs
        </PrimaryButton>
      </PageHeader>
      <div className="max-w-3xl">
        <CostTable figures={figures} />
        <div className="mt-8">
          <Notice title="How to read these figures">
            <strong>Official</strong> figures come from governments, statistics offices, regulators and transit authorities. <strong>Published data</strong>{" "}
            figures come from a reputable published dataset or market report. <strong>Own research</strong> figures are a named business&apos;s own published
            price, which we recorded and re-checked. See our{" "}
            <Link href="/methodology/" className="underline">methodology</Link>.
          </Notice>
        </div>
        <AdSlot position="data-end" path={path} />
        <Disclaimer>Prices vary by neighborhood, lifestyle and time. General information only, not financial advice.</Disclaimer>
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Dataset",
          name: `Cost of living in ${c.name}`,
          description: `Sourced and dated cost-of-living figures for ${c.name}, ${c.country.name}.`,
          url: absoluteUrl(path),
          dateModified: latest.toISOString(),
          creator: { "@type": "Organization", name: "PlanToRelocate" },
          spatialCoverage: { "@type": "Place", name: `${c.name}, ${c.country.name}` },
          variableMeasured: [...new Set(figures.map((f) => f.definition.label))],
        }}
      />
    </Container>
  );
}
