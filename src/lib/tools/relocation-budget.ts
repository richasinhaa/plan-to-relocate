export type OneOffCost = { id: string; label: string; amount: number };

export type RelocationBudgetInput = {
  oneOffCosts: OneOffCost[];
  /** Monthly rent at the destination, used for the deposit and first month. */
  monthlyRent: number;
  /** Deposit size in months of rent (varies by country and landlord). */
  depositMonths: number;
  /** Months of rent paid upfront in addition to the deposit. */
  rentInAdvanceMonths: number;
  /** Expected monthly living costs at the destination, excluding rent. */
  monthlyLivingCosts: number;
  /** How many months of (rent + living costs) to hold as an emergency fund. */
  emergencyFundMonths: number;
  /** Contingency added to one-off costs, e.g. 0.1 for 10%. */
  contingencyRate: number;
  /** Savings already set aside for the move. */
  currentSavings: number;
  /** How much the user can save each month before the move. */
  monthlySavings: number;
};

export type RelocationBudgetResult = {
  oneOffSubtotal: number;
  contingency: number;
  housingUpfront: number;
  emergencyFund: number;
  total: number;
  shortfall: number;
  /** Months of saving needed to close the shortfall; null if it can't be closed. */
  monthsToSave: number | null;
};

export function calculateRelocationBudget(i: RelocationBudgetInput): RelocationBudgetResult {
  const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  const oneOffSubtotal = i.oneOffCosts.reduce((s, c) => s + pos(c.amount), 0);
  const contingency = oneOffSubtotal * pos(i.contingencyRate);
  const housingUpfront = pos(i.monthlyRent) * (pos(i.depositMonths) + pos(i.rentInAdvanceMonths));
  const emergencyFund = (pos(i.monthlyRent) + pos(i.monthlyLivingCosts)) * pos(i.emergencyFundMonths);
  const total = oneOffSubtotal + contingency + housingUpfront + emergencyFund;
  const shortfall = Math.max(0, total - pos(i.currentSavings));
  const monthsToSave = shortfall === 0 ? 0 : pos(i.monthlySavings) > 0 ? Math.ceil(shortfall / pos(i.monthlySavings)) : null;
  return { oneOffSubtotal, contingency, housingUpfront, emergencyFund, total, shortfall, monthsToSave };
}
