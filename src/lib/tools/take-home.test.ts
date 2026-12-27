import { describe, expect, it } from "vitest";
import { takeHome } from "./take-home";

const net = (slug: string, g: number, region?: string, extra?: Record<string, string>) => takeHome(slug, g, region, extra)!.net;
const line = (slug: string, g: number, label: RegExp, region?: string, extra?: Record<string, string>) =>
  takeHome(slug, g, region, extra)!.lines.find((l) => label.test(l.label))?.amount ?? 0;

// Expected values are the worked examples in the research behind the calculator (and, for Germany, the official BMF calculator).
describe("take-home pay", () => {
  it("United States, federal and states", () => {
    expect(net("united-states", 60000, "TX")).toBeCloseTo(50390, 0);
    expect(net("united-states", 120000, "FL")).toBeCloseTo(93250, 0);
    expect(net("united-states", 60000, "CA")).toBeCloseTo(48036.92, 0);
    expect(net("united-states", 120000, "CA")).toBeCloseTo(84919.14, 0);
    expect(line("united-states", 120000, /New York State/, "NY")).toBeCloseTo(6180.11, 0);
    expect(net("united-states", 60000, "NYC")).toBeCloseTo(45856.31, 0);
    expect(net("united-states", 120000, "NYC")).toBeCloseTo(82853.6, 0);
    expect(net("united-states", 60000, "MA")).toBeCloseTo(47710, 0);
    expect(net("united-states", 60000, "IL")).toBeCloseTo(47564.79, 0);
    expect(net("united-states", 120000, "NJ")).toBeCloseTo(87795.95, 0);
    expect(net("united-states", 60000, "WA")).toBeCloseTo(49557.7, 0);
    expect(net("united-states", 120000, "VA")).toBeCloseTo(87164.1, 0);
    expect(net("united-states", 60000, "GA")).toBeCloseTo(48144.5, 0);
    expect(net("united-states", 120000, "CO")).toBeCloseTo(88678.4, 0);
    expect(net("united-states", 60000, "NC")).toBeCloseTo(48504.73, 0);
  });
  it("Canada", () => {
    expect(line("canada", 60000, /Federal/, "ON")).toBeCloseTo(5338.3, 0);
    expect(net("canada", 60000, "ON")).toBeCloseTo(47339.75, 0);
    expect(net("canada", 120000, "ON")).toBeCloseTo(87342.77, 0);
    expect(net("canada", 60000, "BC")).toBeCloseTo(47754.57, 0);
    expect(net("canada", 120000, "AB")).toBeCloseTo(88257.96, 0);
  });
  it("United Kingdom", () => {
    expect(net("united-kingdom", 60000, "ruk")).toBeCloseTo(45357.4, 1);
    expect(net("united-kingdom", 120000, "ruk")).toBeCloseTo(76157.4, 1);
    expect(net("united-kingdom", 60000, "scotland")).toBeCloseTo(43607.35, 0);
    expect(line("united-kingdom", 60000, /Student loan/, "ruk", { loan: "plan2" })).toBeCloseTo(2755.35, 1);
  });
  it("Ireland", () => {
    expect(net("ireland", 60000)).toBeCloseTo(44924.68, 1);
    expect(net("ireland", 120000)).toBeCloseTo(74084.38, 1);
  });
  it("Australia 2026-27 with the $1,000 deduction", () => {
    expect(net("australia", 60000)).toBeCloseTo(50715, 0);
    expect(net("australia", 120000)).toBeCloseTo(91400, 0);
  });
  it("Germany matches the official BMF payroll tax calculator", () => {
    expect(line("germany", 50000, /Lohnsteuer/)).toBe(6788);
    expect(line("germany", 90000, /Lohnsteuer/)).toBe(19438);
    expect(line("germany", 100000, /Lohnsteuer/)).toBe(23248);
    expect(line("germany", 100000, /Solidarity/)).toBeCloseTo(344.86, 2);
    expect(net("germany", 50000)).toBeCloseTo(32337, 0);
    expect(net("germany", 100000)).toBeCloseTo(58030.01, 0);
    expect(line("germany", 50000, /Church/, undefined, { church: "9" })).toBeCloseTo(610.92, 2);
  });
  it("Netherlands, with and without the 30% ruling", () => {
    expect(net("netherlands", 50000)).toBeCloseTo(39140.33, 1);
    expect(net("netherlands", 100000)).toBeCloseTo(62710.89, 1);
    expect(net("netherlands", 100000, undefined, { ruling: "yes" })).toBeCloseTo(79046.73, 1);
  });
  it("Portugal", () => {
    expect(net("portugal", 50000)).toBeCloseTo(33235.27, 1);
    expect(net("portugal", 100000)).toBeCloseTo(57613.71, 1);
  });
  it("Singapore", () => {
    expect(net("singapore", 80000)).toBeCloseTo(76720, 0);
    expect(net("singapore", 160000)).toBeCloseTo(146200, 0);
    expect(net("singapore", 80000, undefined, { status: "citizen" })).toBeCloseTo(61840, 0);
    expect(net("singapore", 160000, undefined, { status: "citizen" })).toBeCloseTo(129880, 0);
  });
  it("UAE and bad input", () => {
    expect(net("united-arab-emirates", 300000)).toBe(300000);
    expect(takeHome("germany", 0)).toBeNull();
    expect(takeHome("nowhere", 50000)).toBeNull();
  });
});
