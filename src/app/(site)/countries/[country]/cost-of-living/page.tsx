import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, PageHeader } from "@/components/ui";
import { CostTable } from "@/components/cost-table";
import { prisma } from "@/lib/db";
import { dataPageReady, notFoundOrRedirect, verifiedFigures } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ country: string }> };

async function load(slug: string) {
  const country = await prisma.country.findUnique({ where: { slug } });
  if (!country || country.status !== "PUBLISHED") return null;
  const figures = await verifiedFigures({ countryId: country.id });
  return dataPageReady(figures) ? { country, figures } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country } = await params;
  const d = await load(country);
  if (!d) return {};
  return pageMetadata({
    title: `Cost of living in ${d.country.name}: sourced figures`,
    description: `National cost-of-living figures for ${d.country.name}, sourced and dated.`,
    path: `/countries/${d.country.slug}/cost-of-living/`,
  });
}

export default async function CountryCostPage({ params }: Props) {
  const { country } = await params;
  const d = await load(country);
  if (!d) return notFoundOrRedirect(`/countries/${country}/cost-of-living/`);
  const path = `/countries/${d.country.slug}/cost-of-living/`;
  return (
    <Container>
      <Breadcrumbs
        items={[
          { name: "Destinations", path: "/countries/" },
          { name: d.country.name, path: `/countries/${d.country.slug}/` },
          { name: "Cost of living", path },
        ]}
      />
      <PageHeader title={`Cost of living in ${d.country.name}`} intro="National figures. City pages show local prices." />
      <div className="max-w-3xl">
        <CostTable figures={d.figures} />
        <Disclaimer>General information only, not financial advice.</Disclaimer>
      </div>
    </Container>
  );
}
