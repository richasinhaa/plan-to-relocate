import { ToolShell } from "../_layout-parts";
import { RelocationBudgetPlanner } from "@/components/tools/relocation-budget-planner";
import { pageMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools/registry";

const tool = TOOLS.find((t) => t.slug === "relocation-budget-planner")!;
export const metadata = pageMetadata({ title: `${tool.name}: how much do you need to move?`, description: tool.description, path: `/tools/${tool.slug}/` });

export default function Page() {
  return (
    <ToolShell
      tool={tool}
      how={
        <>
          <p>
            <strong>Total you need</strong> = one-off costs + contingency + (monthly rent × (deposit months + months paid upfront)) + ((monthly rent +
            monthly living costs) × emergency-fund months).
          </p>
          <p>
            <strong>Months to save</strong> = (total − savings already set aside) ÷ monthly savings, rounded up.
          </p>
          <p>
            The starting values (1 month&apos;s deposit, 1 month upfront, 3 months&apos; emergency fund and 10% contingency) are only placeholders to
            get you started. Deposit rules and customs differ by country and landlord, so change them to match your destination.
          </p>
        </>
      }
    >
      <RelocationBudgetPlanner />
    </ToolShell>
  );
}
