import { Effect, Layer, ManagedRuntime } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";

import {
  makeSocialProfilesLayer,
  SocialProfiles,
  toTokscalePreview,
} from "@/features/social/profiles";
import type { SocialProfileData } from "@/features/social/profiles";
import type {
  DailyUsage,
  TokscaleProfile,
} from "@/integrations/tokscale/client";

const profileData: SocialProfileData = {
  github: null,
  x: {
    name: "Example",
    handle: "example",
    description: "",
    location: "",
    followers: 1,
    following: 0,
    posts: null,
    avatarUrl: null,
    bannerUrl: null,
  },
  tokscale: null,
};

const loadSocialProfiles = Effect.gen(function* loadSocialProfilesProgram() {
  const service = yield* SocialProfiles;

  return yield* service.load();
});

const createDay = (date: string, intensity: number): DailyUsage => {
  const tokenBreakdown = {
    input: 100,
    output: 100,
    cacheRead: 0,
    cacheWrite: 0,
    reasoning: 0,
  };

  return {
    date,
    intensity,
    tokenBreakdown,
    totals: { tokens: 200, cost: 1, messages: 1 },
    clients: [
      {
        client: "codex",
        cost: 1,
        modelId: "gpt-6-luna",
        models: {
          "gpt-6-luna": {
            ...tokenBreakdown,
            cost: 1,
            tokens: 200,
            messages: 1,
          },
        },
        tokens: tokenBreakdown,
        messages: 1,
      },
    ],
  };
};

const createProfile = (
  contributions: readonly DailyUsage[],
  totalTokens: number
): TokscaleProfile => ({
  stats: {
    totalTokens,
    totalCost: totalTokens / 200,
    inputTokens: totalTokens / 2,
    outputTokens: totalTokens / 2,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    submissionCount: contributions.length,
    activeDays: contributions.length,
    sessionCount: contributions.length,
  },
  updatedAt: "2027-01-02T00:00:00Z",
  modelUsage: [
    { model: "gpt-6-luna", tokens: totalTokens, cost: 1, percentage: 100 },
  ],
  contributions,
});

// 2027-01-02 is a Saturday, so the final week runs Sunday to Saturday.
const sparseProfile = createProfile(
  [createDay("2026-12-27", 2), createDay("2027-01-02", 4)],
  400
);

describe("Tokscale social preview", () => {
  it("keeps three totals and heatmap levels with zero for gaps", () => {
    const preview = toTokscalePreview(sparseProfile);

    expect(Object.keys(preview)).toStrictEqual(["stats", "weeks"]);
    expect(preview.stats).toStrictEqual({
      totalTokens: 400,
      totalCost: 2,
      activeDays: 2,
    });
    expect(preview.weeks).toHaveLength(53);
    expect(preview.weeks.at(-1)).toStrictEqual([2, 0, 0, 0, 0, 0, 4]);
    expect(preview.weeks.flat().filter((level) => level !== 0)).toStrictEqual([
      2, 4,
    ]);
  });

  it("serializes far smaller than a dense profile", () => {
    const dense = createProfile(
      Array.from({ length: 365 }, (_, offset) =>
        createDay(
          new Date(Date.parse("2027-01-02") - offset * 86_400_000)
            .toISOString()
            .slice(0, 10),
          1
        )
      ),
      73_000
    );

    const serialized = JSON.stringify(toTokscalePreview(dense));

    expect(serialized).not.toMatch(/clients|tokenBreakdown|modelUsage/u);
    expect(serialized.length).toBeLessThan(JSON.stringify(dense).length / 10);
  });

  it("projects a snapshot that arrives after the providers are cached", async () => {
    const snapshots = [
      null,
      { data: sparseProfile, refreshedAt: "2027-01-02T00:00:00Z" },
    ];

    let tokscaleCalls = 0;

    const runtime = ManagedRuntime.make(
      makeSocialProfilesLayer({
        loadProviders: () => Effect.succeed(profileData),
        loadTokscale: () =>
          Effect.sync(() => {
            const snapshot = snapshots[tokscaleCalls] ?? null;
            tokscaleCalls += 1;

            return snapshot;
          }),
      })
    );

    try {
      const missing = await runtime.runPromise(loadSocialProfiles);
      const late = await runtime.runPromise(loadSocialProfiles);

      expect(missing).toStrictEqual(profileData);
      expect(late).toStrictEqual({
        ...profileData,
        tokscale: toTokscalePreview(sparseProfile),
      });
    } finally {
      await runtime.dispose();
    }
  });

  it("keeps zero totals and an empty grid for a profile without usage", () => {
    expect(toTokscalePreview(createProfile([], 0))).toStrictEqual({
      stats: { totalTokens: 0, totalCost: 0, activeDays: 0 },
      weeks: [],
    });
  });
});

describe("social profile cache", () => {
  it("shares cached provider data across calls while checking missing Tokscale data", async () => {
    let providerCalls = 0;
    let tokscaleCalls = 0;

    const runtime = ManagedRuntime.make(
      makeSocialProfilesLayer({
        loadProviders: () =>
          Effect.sync(() => {
            providerCalls += 1;

            return profileData;
          }),
        loadTokscale: () =>
          Effect.sync(() => {
            tokscaleCalls += 1;

            return null;
          }),
      })
    );

    try {
      const results = await runtime.runPromise(
        Effect.all([loadSocialProfiles, loadSocialProfiles], {
          concurrency: "unbounded",
        })
      );

      await runtime.runPromise(loadSocialProfiles);

      expect(results).toStrictEqual([profileData, profileData]);
      expect(providerCalls).toBe(1);
      expect(tokscaleCalls).toBe(3);
    } finally {
      await runtime.dispose();
    }
  });

  it("does not cache a result when no provider returns profile data", async () => {
    let providerCalls = 0;

    const emptyData: SocialProfileData = {
      github: null,
      x: null,
      tokscale: null,
    };

    const runtime = ManagedRuntime.make(
      makeSocialProfilesLayer({
        loadProviders: () =>
          Effect.sync(() => {
            providerCalls += 1;

            return emptyData;
          }),
        loadTokscale: () => Effect.succeed(null),
      })
    );

    try {
      await runtime.runPromise(loadSocialProfiles);
      await runtime.runPromise(loadSocialProfiles);

      expect(providerCalls).toBe(2);
    } finally {
      await runtime.dispose();
    }
  });

  it("expires provider data after thirty minutes", async () => {
    let providerCalls = 0;

    const layer = makeSocialProfilesLayer({
      loadProviders: () =>
        Effect.sync(() => {
          providerCalls += 1;

          return profileData;
        }),
      loadTokscale: () => Effect.succeed(null),
    }).pipe(Layer.provideMerge(TestClock.layer()));

    await Effect.runPromise(
      Effect.provide(
        Effect.gen(function* expireSocialProfileCache() {
          const service = yield* SocialProfiles;
          yield* service.load();
          yield* service.load();
          yield* TestClock.adjust("30 minutes");
          yield* service.load();
        }),
        layer
      )
    );

    expect(providerCalls).toBe(2);
  });
});
