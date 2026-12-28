import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, Notice, PageHeader, PrimaryButton } from "@/components/ui";
import { CostTable } from "@/components/cost-table";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { prisma } from "@/lib/db";
import { dataPageReady, notFoundOrRedirect, verifiedFigures } from "@/lib/data";
import { Faqs } from "@/components/article/parts";
import { cityCostFaqs, faqJsonLd } from "@/lib/data-faqs";
import { formatDate, formatMoney } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ city: string }> };

type Loaded = NonNullable<Awaited<ReturnType<typeof load>>>;

function faqsFor({ city, figures }: Loaded) {
  return cityCostFaqs(
    city.name,
    figures.map((f) => ({
      key: f.definition.key, label: f.definition.label, category: f.definition.category, unit: f.definition.unit,
      value: Number(f.value), currency: f.currencyCode, sourceName: f.sourceName, referencePeriod: f.referencePeriod, retrievedOn: f.retrievedOn,
    })),
  );
}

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
  // Searchers add the year ("cost of living in dubai 2027"), and a real rent figure in the snippet earns the click.
  const latest = d.figures.reduce((m, f) => (f.retrievedOn > m ? f.retrievedOn : m), d.figures[0].retrievedOn);
  const year = latest.getUTCFullYear();
  const rent = ["rent_1bed_centre_monthly", "rent_1bed_official_monthly", "rent_1bed_outside_monthly"].map((k) => d.figures.find((f) => f.definition.key === k)).find(Boolean);
  const rentBit = rent ? `1-bed rent ${formatMoney(Number(rent.value), rent.currencyCode)} a month. ` : "";
  return pageMetadata({
    title: `Cost of living in ${d.city.name} (${year}): rent, bills, food`,
    description: `${rentBit}Rent, transport, groceries, bills and salaries in ${d.city.name}: ${d.figures.length} sourced, dated prices, checked ${formatDate(latest)}.`.slice(0, 160),
    path: `/cities/${d.city.slug}/cost-of-living/`,
    modifiedTime: latest,
  });
}

export default async function CityCostPage({ params }: Props) {
  const { city } = await params;
  const d = await load(city);
  if (!d) return notFoundOrRedirect(`/cities/${city}/cost-of-living/`);
  const { city: c, figures } = d;
  const path = `/cities/${c.slug}/cost-of-living/`;
  const latest = figures.reduce((m, f) => (f.retrievedOn > m ? f.retrievedOn : m), figures[0].retrievedOn);
  const faqs = faqsFor(d);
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
        <Faqs faqs={faqs} />
        <AdSlot position="data-end" path={path} />
        <Disclaimer>Prices vary by neighborhood, lifestyle and time. General information only, not financial advice.</Disclaimer>
      </div>
      {faqs.length > 0 && <JsonLd data={faqJsonLd(faqs)} />}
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
