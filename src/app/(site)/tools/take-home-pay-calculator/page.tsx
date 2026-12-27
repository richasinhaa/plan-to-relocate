import { ToolShell, toolMetadata } from "../_layout-parts";
import { TakeHomePay } from "@/components/tools/take-home-pay";
import { TOOLS } from "@/lib/tools/registry";
import { COUNTRIES } from "@/lib/tools/take-home";
import { latestRates } from "@/lib/data";

const tool = TOOLS.find((t) => t.slug === "take-home-pay-calculator")!;
export function generateMetadata() {
  return toolMetadata(tool, "Take-home pay calculator: salary after tax in 10 countries");
}

type Props = { searchParams: Promise<{ country?: string }> };

export default async function Page({ searchParams }: Props) {
  const { country } = await searchParams;
  const rates = await latestRates().catch(() => []);
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            <strong>Take-home pay</strong> = salary before tax − income tax − employee social contributions. Each country uses its own official rates,
            bands, allowances and credits for the tax year shown, for a single employee with no dependants and one employer.
          </p>
          <p>
            Germany follows the official payroll tax method for tax class I. Canada and Australia are worked out on the annual tax-return basis, so
            payroll withholding during the year can differ slightly. Employer contributions, pensions and salary sacrifice are not included.
          </p>
          <p>
            <strong>The same salary in each country</strong> converts your salary at our latest stored exchange rates, works out take-home pay there,
            and converts it back.
          </p>
        </>
      }
    >
      <TakeHomePay initialCountry={COUNTRIES.some((c) => c.slug === country) ? country : undefined} rates={rates} />
    </ToolShell>
  );
}
