import type { ReactNode } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, PageHeader } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { absoluteUrl } from "@/lib/site";
import type { ToolInfo } from "@/lib/tools/registry";

export function ToolShell({ tool, children, how }: { tool: ToolInfo; children: ReactNode; how: ReactNode }) {
  const path = `/tools/${tool.slug}/`;
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Tools", path: "/tools/" }, { name: tool.name, path }]} />
      <PageHeader title={tool.name} intro={tool.description} />
      {children}
      <section className="mt-14 max-w-3xl">
        <h2 className="text-2xl font-bold">How this is calculated</h2>
        <div className="prose-ptr mt-3 !text-base">{how}</div>
        <p className="mt-4 text-sm text-slate-600">
          Read our <Link href="/methodology/" className="underline">methodology</Link> for how we source and verify data.
        </p>
      </section>
      <AdSlot position="tool-end" path={path} />
      <Disclaimer>Results are estimates based on the numbers you enter. General information only, not financial advice.</Disclaimer>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: tool.name,
          description: tool.description,
          url: absoluteUrl(path),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
    </Container>
  );
}
