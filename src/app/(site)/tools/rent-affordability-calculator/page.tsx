import { ToolShell, toolMetadata } from "../_layout-parts";
import { RentAffordability } from "@/components/tools/rent-affordability";
import { TOOLS } from "@/lib/tools/registry";
import { PLACES } from "@/lib/tools/rent-afford";

const tool = TOOLS.find((t) => t.slug === "rent-affordability-calculator")!;
export function generateMetadata() {
  return toolMetadata(tool, "Rent affordability calculator: how much rent can I afford abroad?");
}

type Props = { searchParams: Promise<{ place?: string }> };

export default async function Page({ searchParams }: Props) {
  const { place } = await searchParams;
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            <strong>Rent within the benchmark</strong> = monthly income × benchmark % − monthly utilities. The benchmark is 30% of income before tax in the
            USA, Canada, the UK and Australia (HUD, CMHC, ONS, AIHW) and 40% of income after tax in Ireland, the Netherlands, Germany and Portugal
            (Eurostat). Singapore and the UAE publish none.
          </p>
          <p>
            <strong>Share of income on housing</strong> = (rent + utilities + any monthly municipality fee) ÷ monthly income.
          </p>
          <p>
            <strong>Cash to move in</strong> = first rent payment (one month, or the legal advance-rent amount, or the first cheque in the UAE) + deposit +
            fixed fees. Deposits set in weeks use weeks = monthly rent × 12 ÷ 52.
          </p>
        </>
      }
    >
      <RentAffordability initialPlace={PLACES.some((p) => p.id === place) ? place : undefined} />
    </ToolShell>
  );
}
