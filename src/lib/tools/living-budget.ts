export type ExpenseLine = { id: string; label: string; amount: number; group: "housing" | "essentials" | "lifestyle" | "savings" };

export type LivingBudgetInput = {
  /** Monthly take-home pay after tax and deductions, entered by the user. */
  netMonthlyIncome: number;
  expenses: ExpenseLine[];
};

export type LivingBudgetResult = {
  totalExpenses: number;
  surplus: number;
  /** Surplus as a share of take-home pay (negative when spending exceeds income). */
  surplusRate: number | null;
  housingTotal: number;
  /** Housing as a share of take-home pay. */
  housingShare: number | null;
  byGroup: Record<ExpenseLine["group"], number>;
  notes: string[];
};

/**
 * Rule-of-thumb threshold used only to flag a result for the reader's attention.
 * Commonly cited as a budgeting guideline; it is not an official standard.
 */
export const HOUSING_SHARE_GUIDELINE = 0.3;

export function calculateLivingBudget(input: LivingBudgetInput): LivingBudgetResult {
  const income = Math.max(0, finite(input.netMonthlyIncome));
  const byGroup = { housing: 0, essentials: 0, lifestyle: 0, savings: 0 };
  for (const e of input.expenses) byGroup[e.group] += Math.max(0, finite(e.amount));
  const totalExpenses = byGroup.housing + byGroup.essentials + byGroup.lifestyle + byGroup.savings;
  const surplus = income - totalExpenses;
  const surplusRate = income > 0 ? surplus / income : null;
  const housingShare = income > 0 ? byGroup.housing / income : null;

  const notes: string[] = [];
  if (income === 0) notes.push("Enter your monthly take-home pay to see how far it goes.");
  if (housingShare !== null && housingShare > HOUSING_SHARE_GUIDELINE)
    notes.push(
      `Housing takes ${(housingShare * 100).toFixed(0)}% of take-home pay, above the commonly used 30% rule of thumb.`,
    );
  if (income > 0 && surplus < 0) notes.push("Planned spending is higher than take-home pay.");

  return { totalExpenses, surplus, surplusRate, housingTotal: byGroup.housing, housingShare, byGroup, notes };
}

function finite(n: number): number {
  return Number.isFinite(n) ? n : 0;
}
