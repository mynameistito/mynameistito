import { describe, expect, it } from "vitest";

import { nzSkyAt } from "@/features/home/nz-sky";

describe("the New Zealand sky", () => {
  it.each([
    ["2026-12-29T16:59:00Z", "night", "5:59 am"],
    ["2026-12-29T17:00:00Z", "dawn", "6:00 am"],
    ["2026-12-29T19:00:00Z", "day", "8:00 am"],
    ["2026-12-30T05:00:00Z", "dusk", "6:00 pm"],
    ["2026-12-30T08:00:00Z", "night", "9:00 pm"],
    ["2026-12-30T11:05:00Z", "night", "12:05 am"],
  ])("paints %s as %s at %s", (moment, phase, time) => {
    expect(nzSkyAt(Date.parse(moment))).toStrictEqual({ phase, time });
  });

  it("follows daylight saving", () => {
    expect(nzSkyAt(Date.parse("2026-07-01T00:00:00Z")).time).toBe("12:00 pm");
    expect(nzSkyAt(Date.parse("2026-12-01T00:00:00Z")).time).toBe("1:00 pm");
  });
});
