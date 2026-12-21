import Link from "next/link";
import type { Pillar } from "@prisma/client";
import { ArrowRight, Calculator } from "lucide-react";
import { toolContent } from "@/lib/tools/content";

const BY_PILLAR: Partial<Record<Pillar, string>> = {
  COST_OF_LIVING: "salary-living-expense-calculator",
  MONEY: "salary-living-expense-calculator",
  CAREER: "salary-living-expense-calculator",
  WHERE_TO_LIVE: "salary-living-expense-calculator",
  RELOCATION: "relocation-budget-planner",
  HOUSING: "relocation-budget-planner",
};
const COPY: Record<string, { label: string; text: string; button: string }> = {
  "salary-living-expense-calculator": {
    label: "Relocation salary calculator",
    text: "Enter your take-home pay, rent and bills to see what's left each month and whether the salary works.",
    button: "Check your salary",
  },
  "relocation-budget-planner": {
    label: "Relocation cost calculator",
    text: "Add up visas, flights, shipping, deposit and a cash buffer to see how much you need before you move.",
    button: "Work out your moving budget",
  },
};

/** Points article readers to the calculator that fits the article's section. */
export function CalculatorCta({ pillar, className = "" }: { pillar: Pillar; className?: string }) {
  const slug = BY_PILLAR[pillar];
  if (!slug) return null;
  const copy = COPY[slug];
  const label = toolContent(slug)?.h1 ?? copy.label;
  return (
    <aside className={`rounded-3xl border border-orange-200/70 bg-orange-50/60 p-5 sm:p-6 ${className}`}>
      <div className="flex items-start gap-4">
        <Calculator className="mt-0.5 h-6 w-6 shrink-0 text-orange-600" />
        <div>
          <p className="font-semibold text-navy-900">Free tool: {label}</p>
          <p className="mt-1 text-sm text-slate-700">{copy.text}</p>
          <Link href={`/tools/${slug}/`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800">
            {copy.button} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
