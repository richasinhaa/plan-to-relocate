import { describe, expect, it } from "vitest";
import { calculateRent, defaultDeposit, PLACES } from "./rent-afford";

const base = { incomePeriod: "month" as const, incomeBasis: "gross" as const, utilities: 0, cheques: 4 };

describe("rent affordability", () => {
  it("uses the 30% gross benchmark in England and caps the deposit at 5 weeks", () => {
    const r = calculateRent({ ...base, place: "uk-eng", income: 4000, rent: 1300, deposit: 5 })!;
    expect(r.maxRent).toBe(1200);
    expect(r.status).toBe("over");
    expect(r.depositAmount).toBeCloseTo((1300 * 12) / 52 * 5, 2);
    expect(r.overCap).toBe(false);
    expect(r.firstRent).toBe(1300);
  });
  it("allows 6 weeks in England when annual rent is £50,000 or more", () => {
    const r = calculateRent({ ...base, place: "uk-eng", income: 20000, rent: 4500, deposit: 6 })!;
    expect(r.depositCap).toBe(6);
    expect(r.overCap).toBe(false);
  });
  it("flags a German deposit above three months", () => {
    const r = calculateRent({ ...base, place: "de", incomeBasis: "net", income: 3000, rent: 1000, deposit: 4 })!;
    expect(r.overCap).toBe(true);
    expect(r.maxRent).toBe(1200); // 40% of disposable income
    expect(r.basisMatches).toBe(true);
  });
  it("marks severe cost burden in the US above 50%", () => {
    const r = calculateRent({ ...base, place: "us-ny", income: 4000, rent: 2100, deposit: 1 })!;
    expect(r.status).toBe("severe");
  });
  it("splits Dubai rent into cheques and adds Ejari and the broker fee", () => {
    const r = calculateRent({ ...base, place: "ae-dxb", income: 30000, rent: 10000, deposit: 1, cheques: 4 })!;
    expect(r.firstRent).toBe(30000);
    expect(r.extras.find((e) => e.label.startsWith("Ejari"))!.amount).toBe(177.75);
    expect(r.extras.find((e) => e.label.startsWith("Agent"))!.amount).toBe(6000);
    expect(r.monthlyFees).toBeCloseTo(500, 5);
    expect(r.benchmarkPct).toBeNull();
  });
  it("defaults the deposit to the legal cap, or 1 month where the law sets none", () => {
    expect(defaultDeposit(PLACES.find((p) => p.id === "sg")!)).toBe(1);
    expect(defaultDeposit(PLACES.find((p) => p.id === "nl")!)).toBe(2);
  });
});
