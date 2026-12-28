import { describe, expect, it } from "vitest";
import { keywordCoverage, keywordProblems, openingText } from "./keyword-checks";

describe("keywordCoverage", () => {
  it("ignores order, stop words and plural endings", () => {
    expect(keywordCoverage("monthly budget single person dubai", "A single person's monthly budget in Dubai")).toBe(1);
    expect(keywordCoverage("cost of living in toronto", "Toronto living costs")).toBe(1);
    expect(keywordCoverage("moving from uk to usa", "UK to USA as a British citizen")).toBeCloseTo(2 / 3);
  });
});

describe("openingText", () => {
  it("skips headings and images", () => {
    expect(openingText("# Title\n\n![x](/a.png)\n\nFirst words here.\n\n## Next\nMore")).toBe("First words here. More");
  });
});

describe("keywordProblems", () => {
  const base = { keyword: "renting in dubai", title: "Renting in Dubai as an expat", metaTitle: null, metaDescription: null, body: "Renting in Dubai starts with Ejari.", faqs: [1, 2, 3] };
  it("passes a well-targeted guide", () => expect(keywordProblems(base)).toEqual([]));
  it("flags a missing keyword and too few FAQs", () => {
    const p = keywordProblems({ ...base, title: "Expat homes", body: "Start with Ejari.", faqs: [] });
    expect(p).toHaveLength(3);
  });
});
