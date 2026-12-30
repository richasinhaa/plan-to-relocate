import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  send: vi.fn(),
  team: [] as { id: string; endpoint: string; p256dh: string; auth: string }[],
  updateMany: vi.fn(async () => ({ count: 1 })),
}));
vi.mock("@/lib/db", () => ({ prisma: { pushSubscriber: { count: async () => 12, findMany: async () => h.team, updateMany: h.updateMany } } }));
vi.mock("@/lib/push", () => ({ pushSender: async () => h.send }));

const sub = { country: "IN", device: "mobile", browser: "Chrome", os: "Android", sourcePath: "/visas/x/" };
const mine = { id: "t1", endpoint: "https://fcm.googleapis.com/x", p256dh: "p", auth: "a" };

describe("new subscriber alerts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    vi.clearAllMocks();
    h.send.mockResolvedValue({});
    h.team = [mine];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("pushes the first at once and groups the next minute's", async () => {
    const { alertNewSubscriber } = await import("./push-admin");
    alertNewSubscriber(sub);
    await vi.advanceTimersByTimeAsync(10);
    expect(JSON.parse(h.send.mock.calls[0][1])).toMatchObject({ title: "New push subscriber from India", body: "Chrome on Android (mobile), on /visas/x/. 12 subscribers now.", icon: expect.stringContaining("/brand/bell-192.png") });
    alertNewSubscriber(sub);
    alertNewSubscriber({ ...sub, country: null });
    await vi.advanceTimersByTimeAsync(1000);
    expect(h.send).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(h.send).toHaveBeenCalledTimes(2);
    expect(JSON.parse(h.send.mock.calls[1][1]).title).toBe("2 new push subscribers");
  });

  it("sends nothing when no admin browser is set up", async () => {
    h.team = [];
    const { alertNewSubscriber } = await import("./push-admin");
    alertNewSubscriber(sub);
    await vi.advanceTimersByTimeAsync(10);
    expect(h.send).not.toHaveBeenCalled();
  });

  it("retires an expired admin browser", async () => {
    h.send.mockRejectedValue(Object.assign(new Error("gone"), { statusCode: 410 }));
    const { alertNewSubscriber } = await import("./push-admin");
    alertNewSubscriber(sub);
    await vi.advanceTimersByTimeAsync(10);
    expect(h.updateMany).toHaveBeenCalled();
  });
});
