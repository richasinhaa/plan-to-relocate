import { describe, expect, it } from "vitest";
import { cityCostFaqs, comparisonFaqs } from "./data-faqs";

const f = (key: string, value: number, currency = "AED", category = "HOUSING", unit = "per month") => ({ key, label: key, category, unit, value, currency, sourceName: "Src", referencePeriod: "2026-12" });

describe("cityCostFaqs", () => {
  it("only asks questions it has figures for", () => {
    const faqs = cityCostFaqs("Dubai", [f("rent_1bed_centre_monthly", 9000), f("transit_monthly_pass", 350, "AED", "TRANSPORT")]);
    expect(faqs.map((x) => x.q)).toEqual(["How much is rent in Dubai?", "How much does public transport cost in Dubai?"]);
    expect(faqs[0].a).toContain("9,000");
    expect(faqs[0].a).toMatch(/AED\s9,000 per month\..*Source: Src, 2026-12\.$/);
  });
  it("returns nothing without figures", () => {
    expect(cityCostFaqs("Nowhere", [])).toEqual([]);
  });
});

describe("comparisonFaqs", () => {
  const a = { slug: "a", name: "A", currency: "USD", figures: [f("rent_1bed_centre_monthly", 2000, "USD"), f("transit_monthly_pass", 100, "USD", "TRANSPORT"), f("milk_1l", 1, "USD", "GROCERIES"), f("eggs_12", 4, "USD", "GROCERIES"), f("median_gross_salary_annual", 60000, "USD", "SALARIES", "per year")] };
  const b = { slug: "b", name: "B", currency: "USD", figures: [f("rent_1bed_centre_monthly", 1000, "USD"), f("transit_monthly_pass", 100, "USD", "TRANSPORT"), f("milk_1l", 2, "USD", "GROCERIES"), f("eggs_12", 3, "USD", "GROCERIES"), f("median_gross_salary_annual", 90000, "USD", "SALARIES", "per year")] };
  it("counts cheaper items without salaries and compares rent", () => {
    const faqs = comparisonFaqs(a, b, []);
    expect(faqs[0].a).toContain("Of the 4 prices");
    expect(faqs[0].a).toContain("A is cheaper on 1 and B is cheaper on 2, and 1 are within 3%");
    expect(faqs.find((x) => x.q.startsWith("Is rent"))!.a).toContain("50% less than A");
    expect(faqs.find((x) => x.q.startsWith("Are salaries"))!.a).toContain("50% more than A");
  });
  it("needs at least four shared items", () => {
    expect(comparisonFaqs({ ...a, figures: a.figures.slice(0, 2) }, b, [])).toEqual([]);
  });
});
