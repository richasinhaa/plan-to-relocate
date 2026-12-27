import { ToolUse } from "@/components/track-clicks";
import type { ReactNode } from "react";
import Link from "next/link";
import type { Source } from "@prisma/client";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Container, Disclaimer, PageHeader } from "@/components/ui";
import { JsonLd } from "@/components/json-ld";
import { AdSlot } from "@/components/ads";
import { Prose } from "@/components/prose";
import { Faqs, SourcesList } from "@/components/article/parts";
import { absoluteUrl } from "@/lib/site";
import { formatDate } from "@/lib/format";
import type { ToolInfo } from "@/lib/tools/registry";
import { toolContent } from "@/lib/tools/content";
import { pageMetadata } from "@/lib/seo";
import { ChecklistOffer } from "@/components/checklist-offer";
import { magnetInfo } from "@/lib/magnet-info";
import { PLANNER, magnetBySlug } from "@/lib/magnets";

const TOOL_MAGNET: Record<string, string> = {
  "salary-living-expense-calculator": "job-offer-abroad-checklist",
  "city-comparison": "renting-abroad-checklist",
  "rent-affordability-calculator": "renting-abroad-checklist",
  "where-should-i-move-quiz": "relocation-planner",
  "work-visa-finder": "job-offer-abroad-checklist",
  "take-home-pay-calculator": "job-offer-abroad-checklist",
  "shipping-cost-calculator": "packing-shipping-checklist",
};

/** Metadata for a calculator page: the fact-checked content file's title and description when there is one. */
export function toolMetadata(tool: ToolInfo, fallbackTitle: string, noindex = false) {
  const c = toolContent(tool.slug);
  return pageMetadata({
    title: c?.metaTitle ?? fallbackTitle,
    description: c?.metaDescription ?? tool.description,
    path: `/tools/${tool.slug}/`,
    noindex,
  });
}

/** Tools that cite their sources as plain text, without links out. */
const NO_OUTBOUND = new Set(["where-should-i-move-quiz", "work-visa-finder", "rent-affordability-calculator", "take-home-pay-calculator", "shipping-cost-calculator"]);

export function ToolShell({ tool, children, how }: { tool: ToolInfo; children: ReactNode; how: ReactNode }) {
  const path = `/tools/${tool.slug}/`;
  const c = toolContent(tool.slug);
  const sources = (c?.sources ?? []).map((s, i) => ({ ...s, id: String(i), accessedOn: new Date(s.accessedOn) })) as unknown as Source[];
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Tools", path: "/tools/" }, { name: tool.name, path }]} />
      <PageHeader
        title={c?.h1 ?? tool.name}
        intro={c?.intro ?? tool.description}
        meta={c?.factCheck ? <>Guide checked {formatDate(c.factCheck.checkedOn)}</> : null}
      />
      <ToolUse tool={tool.slug}>{children}</ToolUse>
      <ChecklistOffer magnet={magnetInfo(magnetBySlug(TOOL_MAGNET[tool.slug]) ?? PLANNER)} className="mt-12 max-w-3xl" />
      <section className="mt-14 max-w-3xl">
        <h2 className="text-2xl font-bold">How this is calculated</h2>
        <div className="prose-ptr mt-3 !text-base">{how}</div>
        <p className="mt-4 text-sm text-slate-600">
          Read our <Link href="/methodology/" className="underline">methodology</Link> for how we source and verify data.
        </p>
      </section>
      {c && (
        <article className="mt-14 max-w-3xl">
          <Prose markdown={c.guide} />
          <Faqs faqs={c.faqs} />
          <SourcesList sources={sources} plain={NO_OUTBOUND.has(tool.slug)} />
        </article>
      )}
      <AdSlot position="tool-end" path={path} />
      <Disclaimer>Results are estimates based on the numbers you enter. General information only, not financial advice.</Disclaimer>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: c?.h1 ?? tool.name,
          alternateName: c ? tool.name : undefined,
          description: c?.metaDescription ?? tool.description,
          url: absoluteUrl(path),
          applicationCategory: "FinanceApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          publisher: { "@type": "Organization", name: "PlanToRelocate", url: absoluteUrl("/") },
        }}
      />
      {c && c.faqs.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: c.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }}
        />
      )}
    </Container>
  );
}
