import { ToolShell, toolMetadata } from "../_layout-parts";
import { ShippingCost } from "@/components/tools/shipping-cost";
import { TOOLS } from "@/lib/tools/registry";
import { DESTINATIONS } from "@/lib/tools/shipping";

const tool = TOOLS.find((t) => t.slug === "shipping-cost-calculator")!;
export function generateMetadata() {
  return toolMetadata(tool, "Shipping cost calculator: moving your belongings abroad");
}

type Props = { searchParams: Promise<{ country?: string }> };

export default async function Page({ searchParams }: Props) {
  const { country } = await searchParams;
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            <strong>Weight</strong> = furnished rooms × 1,000 lb, the US Department of Defense planning estimate for overseas moves. It&apos;s a rough
            guide: the mover&apos;s survey gives the real volume and weight.
          </p>
          <p>
            <strong>Container fill</strong> = your volume ÷ the container&apos;s internal capacity (20 ft: 33.2 m³, 40 ft: 67.7 m³, 40 ft high cube: 76.3
            m³, from the shipping line&apos;s specification). We suggest the next size up above 85% full, because furniture and boxes never fill every
            corner. Under 15 m³, a shared container is usually worth pricing too.
          </p>
          <p>
            <strong>Quote total</strong> = packing and freight + destination charges + insurance (rate × value of your belongings) + storage + anything
            else. <strong>Per m³</strong> = total ÷ your volume, so quotes for slightly different volumes can be compared.
          </p>
        </>
      }
    >
      <ShippingCost initialCountry={DESTINATIONS.some((d) => d.slug === country) ? country : undefined} />
    </ToolShell>
  );
}
