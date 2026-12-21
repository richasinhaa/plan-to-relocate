import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, LinkCard, PageHeader, PrimaryButton } from "@/components/ui";
import { publishedComparisons } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "City comparisons",
  description: "Side-by-side comparisons of living costs, housing and lifestyle between popular cities.",
  path: "/compare/",
});

export default async function ComparePage() {
  const comparisons = await publishedComparisons();
  if (comparisons.length === 0) notFound();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Compare", path: "/compare/" }]} />
      <PageHeader title="Compare cities" intro="In-depth comparisons for popular moves, plus a tool to compare any two cities with verified data.">
        <PrimaryButton href="/tools/city-comparison/" className="mt-6">
          Open the comparison tool
        </PrimaryButton>
      </PageHeader>
      {comparisons.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {comparisons.map((c) => (
            <LinkCard key={c.slug} href={`/compare/${c.slug}/`} title={`${c.cityA.name} vs ${c.cityB.name}`} />
          ))}
        </div>
      )}
    </Container>
  );
}
