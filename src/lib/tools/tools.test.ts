import { describe, it, expect } from "vitest";
import { convert, rateFor } from "./currency";
import { calculateLivingBudget } from "./living-budget";
import { calculateRelocationBudget } from "./relocation-budget";
import { compareCities } from "./city-compare";

const rates = [
  { base: "USD", quote: "GBP", rate: 0.8, asOf: "2026-12-01" },
  { base: "USD", quote: "AED", rate: 3.6725, asOf: "2026-12-01" },
];

describe("currency", () => {
  it("handles same, direct, inverse and cross rates", () => {
    expect(convert(10, "GBP", "GBP", rates)).toBe(10);
    expect(convert(100, "USD", "GBP", rates)).toBeCloseTo(80);
    expect(convert(80, "GBP", "USD", rates)).toBeCloseTo(100);
    expect(rateFor("GBP", "AED", rates)).toBeCloseTo(3.6725 / 0.8);
  });
  it("returns null when no path exists", () => {
    expect(convert(1, "EUR", "GBP", rates)).toBeNull();
  });
});

describe("living budget", () => {
  it("computes surplus, shares and flags", () => {
    const r = calculateLivingBudget({
      netMonthlyIncome: 4000,
      expenses: [
        { id: "1", label: "Rent", amount: 1600, group: "housing" },
        { id: "2", label: "Food", amount: 500, group: "essentials" },
        { id: "3", label: "Fun", amount: 300, group: "lifestyle" },
      ],
    });
    expect(r.totalExpenses).toBe(2400);
    expect(r.surplus).toBe(1600);
    expect(r.surplusRate).toBeCloseTo(0.4);
    expect(r.housingShare).toBeCloseTo(0.4);
    expect(r.notes.some((n) => n.includes("30%"))).toBe(true);
  });
  it("ignores negative or invalid amounts and handles zero income", () => {
    const r = calculateLivingBudget({ netMonthlyIncome: 0, expenses: [{ id: "1", label: "x", amount: -50, group: "essentials" }] });
    expect(r.totalExpenses).toBe(0);
    expect(r.surplusRate).toBeNull();
  });
});

describe("relocation budget", () => {
  it("adds one-offs, contingency, housing upfront and emergency fund", () => {
    const r = calculateRelocationBudget({
      oneOffCosts: [{ id: "a", label: "Flights", amount: 1000 }, { id: "b", label: "Shipping", amount: 2000 }],
      monthlyRent: 1500,
      depositMonths: 1,
      rentInAdvanceMonths: 1,
      monthlyLivingCosts: 1000,
      emergencyFundMonths: 3,
      contingencyRate: 0.1,
      currentSavings: 5000,
      monthlySavings: 1000,
    });
    expect(r.oneOffSubtotal).toBe(3000);
    expect(r.contingency).toBe(300);
    expect(r.housingUpfront).toBe(3000);
    expect(r.emergencyFund).toBe(7500);
    expect(r.total).toBe(13800);
    expect(r.shortfall).toBe(8800);
    expect(r.monthsToSave).toBe(9);
  });
  it("returns null months when nothing can be saved", () => {
    const r = calculateRelocationBudget({
      oneOffCosts: [{ id: "a", label: "x", amount: 100 }], monthlyRent: 0, depositMonths: 0, rentInAdvanceMonths: 0,
      monthlyLivingCosts: 0, emergencyFundMonths: 0, contingencyRate: 0, currentSavings: 0, monthlySavings: 0,
    });
    expect(r.monthsToSave).toBeNull();
  });
});

describe("city compare", () => {
  it("converts to the display currency and computes differences", () => {
    const rows = compareCities(
      [{ key: "rent", label: "Rent", category: "HOUSING", unit: "per month", value: 2000, currency: "GBP" }],
      [{ key: "rent", label: "Rent", category: "HOUSING", unit: "per month", value: 9180.0, currency: "AED" }],
      "USD",
      rates,
    );
    expect(rows[0].a).toBeCloseTo(2500);
    expect(rows[0].b).toBeCloseTo(9180 / 3.6725);
    expect(rows[0].diff).toBeCloseTo(9180 / 3.6725 / 2500 - 1);
  });
  it("keeps rows where one side is missing", () => {
    const rows = compareCities([{ key: "x", label: "X", category: "A", unit: "u", value: 1, currency: "USD" }], [], "USD", rates);
    expect(rows[0].b).toBeNull();
    expect(rows[0].diff).toBeNull();
  });
});

import { withEstimates } from "./cost-estimates";
describe("withEstimates", () => {
  const defs = [
    { key: "milk_1l", label: "Milk", category: "GROCERIES", unit: "per litre" },
    { key: "transit_monthly_pass", label: "Pass", category: "TRANSPORT", unit: "per month" },
  ];
  it("keeps verified figures and fills only the gaps, marked as estimates", () => {
    const verified = [{ key: "transit_monthly_pass", label: "Pass", category: "TRANSPORT", unit: "per month", value: 171.7, currency: "GBP" }];
    const out = withEstimates("london", verified, defs);
    expect(out).toHaveLength(2);
    expect(out[0]).toBe(verified[0]);
    expect(out[1]).toMatchObject({ key: "milk_1l", currency: "GBP", estimate: true });
  });
  it("leaves unknown cities unchanged", () => {
    expect(withEstimates("nowhere", [], defs)).toEqual([]);
  });
});
