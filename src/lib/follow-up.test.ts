import { describe, expect, it } from "vitest";
import { followKey, followSteps, parseFollowKey } from "./follow-up";

describe("follow-up emails", () => {
  it("round-trips the series key and drops unknown countries", () => {
    expect(followKey("quiz", ["canada", "nowhere", "portugal", "germany", "ireland"])).toBe("fu:quiz:canada,portugal,germany");
    expect(parseFollowKey("fu:visa:united-kingdom")).toEqual({ kind: "visa", countries: ["united-kingdom"] });
    expect(parseFollowKey("moving-to-canada")).toBeNull();
    expect(parseFollowKey("fu:visa:nowhere")).toBeNull();
  });
  it("builds three emails pointing at the country's tools", () => {
    const q = followSteps("quiz", ["canada", "portugal", "united-kingdom"]);
    expect(q).toHaveLength(3);
    expect(q[0].button.url).toBe("/tools/work-visa-finder/?country=canada");
    expect(q[0].links.map((l) => l.title)).toEqual(["Work visas for Portugal", "Work visas for the UK"]);
    expect(q[2].button.url).toBe("/my-move-plan/?to=moving-to-canada");
    const v = followSteps("visa", ["germany"]);
    expect(v[1].links[0].url).toBe("/tools/rent-affordability-calculator/?place=de");
    expect(v[2].links[0].url).toBe("/guides/moving-to-europe/");
    for (const s of [...q, ...v]) expect(`${s.subject} ${s.intro} ${s.outro}`).not.toMatch(/\bfree\b/i);
  });
});
