import type { Metadata } from "next";
import { ToolShell } from "../_layout-parts";
import { CityComparison, type CityOption } from "@/components/tools/city-comparison";
import { cityFigures } from "@/lib/tools/city-options";
import { comparisonReady, latestRates, publishedComparisons } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { comparisonCityCount } from "@/lib/tools/ready";
import { TOOLS } from "@/lib/tools/registry";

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
  const [cities, rates, written] = await Promise.all([cityFigures(), latestRates(), publishedComparisons()]);
  const isReady = (c: (typeof cities)[number]) => comparisonReady(c.figures.map((f) => ({ definition: { category: f.category } })));
  const options: CityOption[] = cities.filter(isReady);
  const upcoming = cities.filter((c) => !isReady(c)).map((c) => c.name);
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            Only verified figures with the same item definition are compared. Each city&apos;s prices are converted to the currency you choose using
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
