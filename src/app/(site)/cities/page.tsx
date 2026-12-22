import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, LinkCard, PageHeader } from "@/components/ui";
import { publishedCities } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { REGION_LABELS } from "@/lib/site";

type Props = { searchParams: Promise<{ region?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { region } = await searchParams;
  // Filtered views are noindex and canonicalise to the unfiltered index.
  return pageMetadata({
    title: "City guides and cost of living",
    description: "City guides for newcomers: rent, salaries and sourced cost-of-living data for New York, Toronto, London, Dubai and more.",
    path: "/cities/",
    noindex: Boolean(region),
  });
}

export default async function CitiesPage({ searchParams }: Props) {
  const { region } = await searchParams;
  const all = await publishedCities();
  if (all.length === 0) notFound(); // no empty listings
  const regions = [...new Set(all.map((c) => c.country.region))];
  const cities = region ? all.filter((c) => c.country.region === region) : all;
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Cities", path: "/cities/" }]} />
      <PageHeader title="Cities" intro="Guides and verified cost-of-living data for the cities people move to most." />
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by region">
        {[{ key: "", label: "All" }, ...regions.map((r) => ({ key: r, label: REGION_LABELS[r] ?? r }))].map((r) => (
          <Link
            key={r.key || "all"}
            href={r.key ? `/cities/?region=${r.key}` : "/cities/"}
            className={clsx(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium",
              (region ?? "") === r.key ? "border-navy-900 bg-navy-900 text-white" : "border-slate-300 bg-white text-navy-900 hover:border-slate-400",
            )}
          >
            {r.label}
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map((c) => (
          <LinkCard key={c.slug} href={`/cities/${c.slug}/`} title={c.name} eyebrow={REGION_LABELS[c.country.region]}>
            {c.country.name} · {c.country.currencyCode}
          </LinkCard>
        ))}
      </div>
      {cities.length === 0 && <p className="text-slate-600">No cities published yet.</p>}
    </Container>
  );
}
