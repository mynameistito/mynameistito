import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { startVisitorHeartbeat } from "@/features/visitors/heartbeat";

type Load = Parameters<typeof startVisitorHeartbeat>[2];

type Publish = Parameters<typeof startVisitorHeartbeat>[3];

const counts = { daily: 4, live: 2, total: 17 };

describe("visitor heartbeat", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("document", { visibilityState: "visible" });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ["/", null],
    ["/", undefined],
    ["/blog", "key"],
    ["/blog/post", "key"],
  ] as const)("skips %s with sitekey %s", (path, key) => {
    const load = vi.fn<Load>();
    const stop = startVisitorHeartbeat(path, key, load, vi.fn<Publish>());

    expect(load).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);

    stop();
  });

  it("loads immediately, skips hidden ticks and stops on cleanup", async () => {
    const load = vi.fn<Load>().mockResolvedValue(counts);
    const publish = vi.fn<Publish>();
    const stop = startVisitorHeartbeat("/", "key", load, publish);

    expect(load).toHaveBeenCalledWith("key");

    vi.stubGlobal("document", { visibilityState: "hidden" });
    await vi.advanceTimersByTimeAsync(30_000);

    expect(publish).toHaveBeenCalledExactlyOnceWith(counts);

    vi.stubGlobal("document", { visibilityState: "visible" });
    await vi.advanceTimersByTimeAsync(30_000);

    expect(publish).toHaveBeenCalledTimes(2);

    stop();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("avoids overlapping requests and discards late responses", async () => {
    const pending = Promise.withResolvers<typeof counts>();
    const load = vi.fn<Load>().mockReturnValue(pending.promise);
    const publish = vi.fn<Publish>();
    const stop = startVisitorHeartbeat("/", "key", load, publish);
    await vi.advanceTimersByTimeAsync(30_000);

    expect(load).toHaveBeenCalledOnce();

    stop();
    pending.resolve(counts);
    await vi.advanceTimersByTimeAsync(0);

    expect(publish).not.toHaveBeenCalled();
  });

  it("retries after errors and empty responses", async () => {
    const load = vi
      .fn<Load>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(counts);

    const publish = vi.fn<Publish>();
    const stop = startVisitorHeartbeat("/", "key", load, publish);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(publish).toHaveBeenCalledExactlyOnceWith(counts);

    stop();
  });
});
