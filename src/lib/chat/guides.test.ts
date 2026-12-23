import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
const { search, terms } = await import("./guides");

const guide = (url: string, title: string, sections: [string, string][], description = "") => ({
  url,
  title,
  description,
  pillar: "Relocation",
  updated: "2026-11-01",
  sections: sections.map(([heading, text]) => ({ heading, text })),
});

const guides = [
  guide("/cost-of-living/lisbon/", "Cost of living in Lisbon", [
    ["Rent", "A one-bedroom flat in central Lisbon costs about 1,300 euros a month."],
    ["Food", "Groceries are cheaper than in London."],
  ]),
  guide("/relocation/moving-to-dubai/", "Moving to Dubai with a family", [
    ["Schools", "International schools in Dubai charge fees by grade."],
    ["Visas", "A residence visa is sponsored by your employer."],
  ]),
  guide("/relocation/budget/", "How to budget for an international move", [["Shipping", "Container shipping costs depend on volume."]]),
];

describe("chat retrieval", () => {
  it("drops filler words", () => {
    expect(terms("What does it cost to live in Lisbon?")).toEqual(["cost", "lisbon"]);
  });

  it("ranks the guide whose title matches first and excerpts its best section", () => {
    const hits = search(guides, "How much is rent in Lisbon?");
    expect(hits[0].guide.url).toBe("/cost-of-living/lisbon/");
    expect(hits[0].excerpt).toContain("1,300 euros");
  });

  it("finds a guide by a word that appears only in its body", () => {
    expect(search(guides, "international schools fees")[0].guide.url).toBe("/relocation/moving-to-dubai/");
  });

  it("returns nothing for an empty or off-topic question", () => {
    expect(search(guides, "the and of")).toEqual([]);
    expect(search(guides, "quantum chromodynamics")).toEqual([]);
  });
});
