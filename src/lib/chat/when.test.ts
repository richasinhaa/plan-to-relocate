import { describe, expect, it } from "vitest";
import { dateTime, when } from "./when";

const now = new Date("2026-12-23T12:00:00Z");

describe("when", () => {
  it("reads naturally for recent and older times", () => {
    expect(when(new Date("2026-12-23T11:59:30Z"), now, "UTC")).toBe("just now");
    expect(when(new Date("2026-12-23T11:45:00Z"), now, "UTC")).toBe("15 min ago");
    expect(when(new Date("2026-12-23T09:00:00Z"), now, "UTC")).toBe("3 h ago");
    expect(when(new Date("2026-12-22T14:05:00Z"), now, "UTC")).toBe("yesterday 14:05");
    expect(when(new Date("2026-12-01T09:30:00Z"), now, "UTC")).toBe("1 Dec 2026, 09:30");
  });

  it("uses the viewer's time zone for the clock and the day", () => {
    // 22 Dec 20:00 UTC is already 23 Dec 01:30 in India.
    expect(when(new Date("2026-12-22T20:00:00Z"), now, "Asia/Kolkata")).toBe("today 01:30");
    expect(when(new Date("2026-12-22T20:00:00Z"), now, "UTC")).toBe("yesterday 20:00");
    expect(dateTime(new Date("2026-12-01T09:30:00Z"), "America/New_York")).toBe("1 Dec 2026, 04:30");
  });
});
