import type { Metadata } from "next";
import { ToolShell } from "../_layout-parts";
import { LivingExpenseCalculator, type Prefill } from "@/components/tools/living-expense-calculator";
import { prisma } from "@/lib/db";
import { dataPageReady, verifiedFigures } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools/registry";
import { formatDate } from "@/lib/format";

const tool = TOOLS.find((t) => t.slug === "salary-living-expense-calculator")!;
type Props = { searchParams: Promise<{ city?: string }> };

// Cost-item keys that can prefill a calculator line (Phase 3 cost-item definitions).
const PREFILL_MAP: Record<string, string> = {
  rent_1bed_centre_monthly: "rent",
  utilities_basic_monthly: "utilities",
  internet_monthly: "internet",
  transport_monthly_pass: "transport",
  childcare_fulltime_monthly: "childcare",
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { city } = await searchParams;
  return pageMetadata({ title: `${tool.name}: can you afford it?`, description: tool.description, path: `/tools/${tool.slug}/`, noindex: Boolean(city) });
}

export default async function Page({ searchParams }: Props) {
  const { city: citySlug } = await searchParams;
  let prefill: Prefill[] = [];
  let cityName: string | undefined;
  let cityCurrency: string | undefined;
  if (citySlug) {
    const city = await prisma.city.findUnique({ where: { slug: citySlug }, include: { country: true } });
    if (city && city.status === "PUBLISHED") {
      cityName = city.name;
      cityCurrency = city.country.currencyCode;
      const figures = await verifiedFigures({ cityId: city.id });
      if (city.dataPagePublished && dataPageReady(figures)) {
        prefill = figures
          .filter((f) => PREFILL_MAP[f.definition.key])
          .map((f) => ({
            lineId: PREFILL_MAP[f.definition.key],
            amount: Number(f.value),
            currency: f.currencyCode,
            note: `${f.definition.label}: ${f.sourceName}, ${f.referencePeriod} (checked ${formatDate(f.retrievedOn)})`,
          }));
      }
    }
  }
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            <strong>Left each month</strong> = take-home pay − total monthly costs. <strong>Housing share</strong> = (rent + utilities) ÷ take-home
            pay.
          </p>
          <p>
            We ask for take-home pay rather than gross salary because tax and social contributions differ by country, region and personal
            circumstances. Use your payslip, an offer letter or the official tax calculator for the country you are moving to.
          </p>
          <p>
            The 30% housing flag is a widely used rule of thumb, not an official limit. Where a city has verified data, you can prefill some lines;
            each prefilled amount shows its source and date.
          </p>
        </>
      }
    >
      <LivingExpenseCalculator cityName={cityName} cityCurrency={cityCurrency} prefill={prefill} />
    </ToolShell>
  );
}
