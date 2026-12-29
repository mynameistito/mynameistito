import { describe, expect, it } from "vitest";

import { formatPostDate, formatViews } from "@/features/blog/format";

describe("blog formatting", () => {
  it("writes the post's calendar date in full", () => {
    expect(formatPostDate("2026-10-14")).toBe("14 October 2026");
  });

  it.each([
    [0, "0 views"],
    [1, "1 view"],
    [1234, "1,234 views"],
  ])("labels %d views as %s", (views, label) => {
    expect(formatViews(views)).toBe(label);
  });
});
