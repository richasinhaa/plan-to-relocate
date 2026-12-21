import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, LinkCard, PageHeader } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools/registry";

export const metadata = pageMetadata({
  title: "Relocation calculators and planning tools",
  description: "Free calculators to check a salary against living costs, plan the upfront cost of a move and compare cities.",
  path: "/tools/",
});

export default function ToolsPage() {
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Tools", path: "/tools/" }]} />
      <PageHeader title="Tools" intro="Calculators that show their working, so you can plan a move with numbers you understand." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {TOOLS.map((t) => (
          <LinkCard key={t.slug} href={`/tools/${t.slug}/`} title={t.name}>
            {t.description}
          </LinkCard>
        ))}
      </div>
    </Container>
  );
}
