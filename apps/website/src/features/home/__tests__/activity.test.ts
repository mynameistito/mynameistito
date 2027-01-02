import { Effect } from "effect";
import { describe, expect, it } from "vitest";

import { loadActivity, summarizeActivity } from "@/features/home/activity";

const pullRequest = {
  number: 1,
  state: "Merged",
  title: "Fix a thing",
  url: "https://github.com/example/project/pull/1",
} as const;

describe("home activity totals", () => {
  it("totals pull requests, downloads, and tokens across every source", () => {
    expect(
      summarizeActivity({
        packages: [{ weeklyDownloads: 40 }, { weeklyDownloads: 2 }],
        repositories: [
          { pullRequests: [pullRequest, { ...pullRequest, number: 2 }] },
          { pullRequests: [{ ...pullRequest, number: 3 }] },
        ],
        usage: { activeDays: 307, totalTokens: 62_700_000_000 },
      })
    ).toStrictEqual({
      packages: { count: 2, weeklyDownloads: 42 },
      pullRequests: 3,
      usage: { activeDays: 307, tokens: 62_700_000_000 },
    });
  });

  it("marks sources without data instead of reporting zero", () => {
    expect(
      summarizeActivity({ packages: [], repositories: [], usage: null })
    ).toStrictEqual({ packages: null, pullRequests: null, usage: null });
  });

  it.each([
    [[["Open", "Closed", "Merged"] as const, ["Merged", "Closed"] as const], 3],
    [[["Closed"] as const], 0],
  ])("counts only visible pull requests in %j", (repositories, expected) => {
    expect(
      summarizeActivity({
        packages: [],
        repositories: repositories.map((states) => ({
          pullRequests: states.map((state) => ({ ...pullRequest, state })),
        })),
        usage: null,
      }).pullRequests
    ).toBe(expected);
  });

  it("still resolves when the snapshot storage is not configured", async () => {
    await expect(Effect.runPromise(loadActivity({}))).resolves.toStrictEqual({
      packages: null,
      pullRequests: null,
      usage: null,
    });
  });
});
