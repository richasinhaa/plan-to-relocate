import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, LinkCard, PageHeader } from "@/components/ui";
import { publishedCountries } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { REGION_LABELS } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Country guides",
  description: "Country guides for people planning a move: living costs, cities, and links to official sources.",
  path: "/countries/",
});

export default async function CountriesPage() {
  const countries = await publishedCountries();
  if (countries.length === 0) notFound();
  const regions = [...new Set(countries.map((c) => c.region))];
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Destinations", path: "/countries/" }]} />
      <PageHeader title="Countries" intro="Country guides with the cities we cover and links to official government sources." />
      {regions.map((r) => (
        <section key={r} className="mb-10">
          <h2 className="mb-4 text-xl font-bold">{REGION_LABELS[r] ?? r}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {countries
              .filter((c) => c.region === r)
              .map((c) => (
                <LinkCard key={c.slug} href={`/countries/${c.slug}/`} title={c.name}>
                  {c.cities.length > 0 ? `Cities: ${c.cities.map((x) => x.name).join(", ")}` : `Currency: ${c.currencyCode}`}
                </LinkCard>
              ))}
          </div>
        </section>
      ))}
      {countries.length === 0 && <p className="text-slate-600">No countries published yet.</p>}
    </Container>
  );
}
