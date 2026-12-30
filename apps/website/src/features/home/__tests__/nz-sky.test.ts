import { describe, expect, it } from "vitest";

import { nzSkyAt } from "@/features/home/nz-sky";

const at = (time: string) => nzSkyAt(Date.parse(`2026-12-30T${time}:00+13:00`));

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
    expect(nzSkyAt(Date.parse(moment))).toMatchObject({ phase, time });
  });

  // Midwinter sunset is around 5:10 pm, hours earlier than in summer.
  it.each([
    ["2026-06-20T19:32:00Z", "dawn", "7:32 am"],
    ["2026-06-21T05:10:00Z", "dusk", "5:10 pm"],
    ["2026-06-21T06:30:00Z", "night", "6:30 pm"],
  ])("follows the seasons at %s", (moment, phase, time) => {
    expect(nzSkyAt(Date.parse(moment))).toMatchObject({ phase, time });
  });

  it("lowers the sun until sunset", () => {
    expect(at("20:00").sunHeight).toBe(1);
    expect(at("20:20").sunHeight).toBeLessThan(1);
    expect(at("20:43").sunHeight).toBeLessThan(at("20:20").sunHeight);
    expect(at("20:43").sunHeight).toBeGreaterThan(0);
    expect(at("20:44").sunHeight).toBe(0);
  });

  it("fades to night through civil twilight", () => {
    expect(at("20:43").darkness).toBe(0);
    expect(at("20:44").darkness).toBeGreaterThan(0);
    expect(at("21:11").darkness).toBeGreaterThan(at("20:59").darkness);
    expect(at("21:11").darkness).toBeLessThan(1);
    expect(at("21:15").darkness).toBe(1);
  });

  it("reverses the transition around winter sunrise", () => {
    const before = nzSkyAt(Date.parse("2026-06-21T07:15:00+12:00"));
    const after = nzSkyAt(Date.parse("2026-06-21T07:45:00+12:00"));

    expect(before.sunHeight).toBe(0);
    expect(before.darkness).toBeGreaterThan(0);
    expect(before.phase).toBe("dawn");
    expect(after.sunHeight).toBeGreaterThan(0);
    expect(after.darkness).toBe(0);
  });
});
