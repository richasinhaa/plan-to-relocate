import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
const { conversationId, pagePath } = await import("./log");

describe("chat log input checks", () => {
  it("accepts only UUID conversation ids", () => {
    expect(conversationId("6F9619FF-8B86-4D01-B42D-00CF4FC964FF")).toBe("6f9619ff-8b86-4d01-b42d-00cf4fc964ff");
    expect(conversationId("not-a-uuid")).toBeNull();
    expect(conversationId(42)).toBeNull();
  });

  it("accepts only site-relative page paths", () => {
    expect(pagePath("/relocation/moving-to-lisbon/")).toBe("/relocation/moving-to-lisbon/");
    expect(pagePath("//evil.example/")).toBeNull();
    expect(pagePath("https://evil.example/")).toBeNull();
    expect(pagePath("/has space")).toBeNull();
  });
});
