import { describe, expect, it } from "vitest";
import { cleanAnswers, rankCountries } from "./quiz";

const base = { household: "solo", from: "india", work: "offer", budget: "medium", climate: "any", language: "any", stay: "years", priorities: ["jobs"] };

describe("move quiz", () => {
  it("ranks all ten countries with scores between 0 and 100", () => {
    const r = rankCountries(base);
    expect(r).toHaveLength(10);
    expect(r.every((c) => c.score >= 0 && c.score <= 100)).toBe(true);
    expect(r[0].score).toBeGreaterThanOrEqual(r[9].score);
  });
  it("puts warm, cheap, remote-friendly countries first for a remote worker on a budget who wants sun", () => {
    const r = rankCountries({ ...base, work: "remote", budget: "tight", climate: "warm", priorities: ["cost", "sun"] });
    expect(r.slice(0, 2).map((c) => c.slug)).toContain("portugal");
  });
  it("favors Canada and Australia for job seekers who want to settle", () => {
    const r = rankCountries({ ...base, work: "search", stay: "forever", language: "english", priorities: ["settle"] });
    expect(r.slice(0, 3).map((c) => c.slug)).toEqual(expect.arrayContaining(["canada", "australia"]));
    expect(r.at(-1)!.slug).not.toBe("canada");
  });
  it("drops the UAE for people who want to settle for good", () => {
    const r = rankCountries({ ...base, stay: "forever", priorities: ["settle"] });
    expect(r.findIndex((c) => c.slug === "united-arab-emirates")).toBeGreaterThan(5);
  });
  it("rejects unknown answers", () => {
    expect(cleanAnswers(JSON.stringify({ ...base, budget: "huge" }))).toBeNull();
    expect(cleanAnswers(JSON.stringify(base))).not.toBeNull();
  });
});
