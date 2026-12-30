import { describe, expect, it } from "vitest";

import { nzSkyAt } from "@/features/home/nz-sky";

describe("the New Zealand sky", () => {
  // Hamilton's sun is up from 5:58 am to 8:43 pm on 30 December 2026.
  it.each([
    ["2026-12-29T16:00:00Z", "night", "5:00 am"],
    ["2026-12-29T16:58:00Z", "dawn", "5:58 am"],
    ["2026-12-29T18:00:00Z", "day", "7:00 am"],
    ["2026-12-30T06:30:00Z", "day", "7:30 pm"],
    ["2026-12-30T07:43:00Z", "dusk", "8:43 pm"],
    ["2026-12-30T08:30:00Z", "night", "9:30 pm"],
    ["2026-12-30T11:05:00Z", "night", "12:05 am"],
  ])("paints %s as %s at %s", (moment, phase, time) => {
    expect(nzSkyAt(Date.parse(moment))).toStrictEqual({ phase, time });
  });

  // Midwinter sunset is around 5:10 pm, hours earlier than in summer.
  it.each([
    ["2026-06-20T19:32:00Z", "dawn", "7:32 am"],
    ["2026-06-21T05:10:00Z", "dusk", "5:10 pm"],
    ["2026-06-21T06:30:00Z", "night", "6:30 pm"],
  ])("follows the seasons at %s", (moment, phase, time) => {
    expect(nzSkyAt(Date.parse(moment))).toStrictEqual({ phase, time });
  });
});
