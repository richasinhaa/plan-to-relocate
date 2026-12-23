import { describe, expect, it } from "vitest";
import { linkPlaces } from "./place-links";

const places = [
  { href: "/cities/singapore/", names: ["Singapore"] },
  { href: "/cities/london/", names: ["London"] },
  { href: "/cities/new-york/", names: ["New York City", "NYC"] },
  { href: "/countries/singapore/", names: ["Singapore"] },
];

describe("linkPlaces", () => {
  it("links the first plain mention only, outside headings, links, code and URLs", () => {
    const md = "## Moving to London\n\nRent in [London](/housing/x/) is high. London again, London.\n\nSee https://x.com/London and `London`.";
    const out = linkPlaces(md, places);
    expect(out).toContain("## Moving to London\n");
    expect(out).toContain("[London](/housing/x/)");
    expect(out.match(/\(\/cities\/london\/\)/g)).toHaveLength(1);
    expect(out).toContain("again, London.");
    expect(out).toContain("https://x.com/London and `London`");
  });
  it("does not treat New York (the state) as the city, and links a name shared by a city and a country once", () => {
    const out = linkPlaces("New York state tax. NYC rent. Singapore and Singapore.", places);
    expect(out).toContain("New York state tax");
    expect(out).toContain("[NYC](/cities/new-york/)");
    expect(out).toBe("New York state tax. [NYC](/cities/new-york/) rent. [Singapore](/cities/singapore/) and Singapore.");
  });
  it("skips places the article already links to, and its own page", () => {
    expect(linkPlaces("London. See [the city](/cities/london/).", places)).toBe("London. See [the city](/cities/london/).");
    expect(linkPlaces("London.", places, "/cities/london/")).toBe("London.");
  });
});
