import type { Metadata } from "next";
import { ToolShell } from "../_layout-parts";
import { CityComparison, type CityOption } from "@/components/tools/city-comparison";
import { cityFigures } from "@/lib/tools/city-options";
import { comparisonReady, latestRates, publishedComparisons } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { comparisonCityCount } from "@/lib/tools/ready";
import { TOOLS } from "@/lib/tools/registry";
import { withEstimates } from "@/lib/tools/cost-estimates";
import { prisma } from "@/lib/db";

const tool = TOOLS.find((t) => t.slug === "city-comparison")!;
type Props = { searchParams: Promise<{ a?: string; b?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { a, b } = await searchParams;
  // Tool results are never indexed (Phase 3 §7): only the bare tool page is, and only once two cities have verified data.
  const thin = (await comparisonCityCount()) < 2;
  return pageMetadata({ title: `${tool.name}: cost of living side by side`, description: tool.description, path: `/tools/${tool.slug}/`, noindex: Boolean(a || b) || thin });
}

export default async function Page({ searchParams }: Props) {
  const { a, b } = await searchParams;
  const [cities, rates, written, definitions] = await Promise.all([cityFigures(), latestRates(), publishedComparisons(), prisma.costItemDefinition.findMany()]);
  // Verified official figures first; gaps are filled with clearly marked approximate estimates.
  const withGaps = cities.map((c) => ({ ...c, figures: withEstimates(c.slug, c.figures, definitions) }));
  const isReady = (c: (typeof withGaps)[number]) => comparisonReady(c.figures.map((f) => ({ definition: { category: f.category } })));
  const options: CityOption[] = withGaps.filter(isReady);
  const upcoming = withGaps.filter((c) => !isReady(c)).map((c) => c.name);
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            Figures from official sources are used wherever we have them. Where we don&apos;t yet, the table shows an approximate typical
            price, marked &quot;est.&quot;, so every item has a number; treat these as a rough guide only. Each city&apos;s prices are converted to the currency you choose using
            the latest exchange rates in our system; converted amounts are marked &quot;≈&quot;.
          </p>
          <p>
            <strong>Difference</strong> = (second city − first city) ÷ first city. A positive number means the second city is more expensive for
            that item.
          </p>
        </>
      }
    >
      <CityComparison cities={options} upcoming={upcoming} guides={written.map((c) => c.slug)} rates={rates} initialA={a} initialB={b} />
    </ToolShell>
  );
}
