import { describe, expect, it } from "vitest";
import { CUSTOMS, DESTINATIONS, bestContainer, compareQuotes, containerFit, roomsWeightKg } from "./shipping";

describe("shipping", () => {
  it("estimates weight at 1,000 lb a room", () => {
    expect(roomsWeightKg(1)).toBeCloseTo(453.6, 1);
    expect(roomsWeightKg(5)).toBeCloseTo(2268, 0);
  });
  it("picks the smallest container that fits with room to spare", () => {
    expect(bestContainer(20)?.id).toBe("20ft");
    expect(bestContainer(30)?.id).toBe("40ft"); // 90% of a 20 ft
    expect(bestContainer(60)?.id).toBe("40hc"); // 89% of a 40 ft, 79% of a high cube
    expect(bestContainer(70)).toBeNull();
    expect(containerFit(33.2)[0].fill).toBeCloseTo(1, 5);
  });
  it("totals quotes with insurance as a share of declared value", () => {
    const [a, b] = compareQuotes(
      [
        { name: "A", freight: 5000, destination: 800, insurancePct: 2, storage: 0, other: 0 },
        { name: "B", freight: 4500, destination: 1500, insurancePct: 3, storage: 200, other: 0 },
        { name: "empty", freight: 0, destination: 0, insurancePct: 0, storage: 0, other: 0 },
      ],
      20000,
      25,
    );
    expect(a.total).toBe(6200);
    expect(a.perM3).toBe(248);
    expect(b.total).toBe(6800);
  });
  it("has customs rules for every destination", () => {
    for (const d of DESTINATIONS) expect(CUSTOMS[d.slug]?.conditions.length).toBeGreaterThan(0);
  });
});
