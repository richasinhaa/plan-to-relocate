import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAGNETS, magnetCover, magnetFile, magnetFor } from "./magnets";

describe("free checklists", () => {
  it("has a PDF and a cover for every checklist", () => {
    for (const m of MAGNETS) {
      expect(existsSync(`private${magnetFile(m)}`), m.slug).toBe(true);
      expect(existsSync(`public${magnetCover(m)}`), m.slug).toBe(true);
    }
  });

  it("picks the checklist that fits the topic", () => {
    expect(magnetFor("Moving to Canada with a dog: pet import rules").slug).toBe("moving-with-pets-checklist");
    expect(magnetFor("Portugal D7 visa: documents you need").slug).toBe("documents-checklist");
    expect(magnetFor("Is a 60k salary enough in London?").slug).toBe("job-offer-abroad-checklist");
    expect(magnetFor("Best international schools in Dubai for kids").slug).toBe("moving-with-kids-checklist");
    expect(magnetFor("Lisbon").slug).toBe("relocation-planner");
  });
});
