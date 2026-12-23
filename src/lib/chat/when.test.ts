import { describe, expect, it } from "vitest";
import { when } from "./when";

const now = new Date("2026-12-23T12:00:00Z");

describe("when", () => {
  it("reads naturally for recent and older times", () => {
    expect(when(new Date("2026-12-23T11:59:30Z"), now)).toBe("just now");
    expect(when(new Date("2026-12-23T11:45:00Z"), now)).toBe("15 min ago");
    expect(when(new Date("2026-12-23T09:00:00Z"), now)).toBe("3 h ago");
    expect(when(new Date("2026-12-22T14:05:00Z"), now)).toBe("yesterday 14:05");
    expect(when(new Date("2026-12-01T09:30:00Z"), now)).toBe("1 Dec 2026, 09:30");
  });
});
