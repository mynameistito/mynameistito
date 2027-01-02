import { Effect, Schema } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  buildCalendar,
  latestUsageDay,
  summarizeHarnesses,
  summarizeModels,
  summarizeRecentUsage,
  toHeatmapLevel,
} from "@/features/ai-usage/analytics";
import { AiUsageDashboard } from "@/features/ai-usage/components/dashboard";
import {
  decodeTokscaleResponse,
  TokscaleProfileSchema,
} from "@/integrations/tokscale/client";
import type {
  DailyUsage,
  TokscaleProfile,
} from "@/integrations/tokscale/client";

const createDay = (
  date: string,
  client: string,
  model: string,
  tokens: number,
  cost: number,
  intensity = 1
): DailyUsage => ({
  date,
  intensity,
  totals: { tokens, cost, messages: 0 },
  tokenBreakdown: {
    input: 0,
    output: 0,
    cacheRead: 0,
    cacheWrite: 0,
    reasoning: 0,
  },
  clients: [
    {
      client,
      cost,
      modelId: "",
      models: {
        [model]: {
          cost,
          tokens,
          input: 0,
          output: 0,
          messages: 1,
          cacheRead: 0,
          reasoning: 0,
          cacheWrite: 0,
        },
      },
      tokens: {
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        reasoning: 0,
      },
      messages: 1,
    },
  ],
});

const dashboardProfile: TokscaleProfile = {
  stats: {
    totalTokens: 9000,
    totalCost: 180,
    inputTokens: 9000,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    submissionCount: 3,
    activeDays: 3,
    sessionCount: 3,
  },
  updatedAt: "2026-11-21T20:00:00Z",
  modelUsage: [],
  contributions: [
    createDay("2026-11-21", "codex", "gpt-6-luna", 700, 14),
    createDay("2026-10-23", "codex", "gpt-6-luna", 2300, 46),
    createDay("2026-08-24", "codex", "gpt-6-luna", 6000, 120),
  ],
};

const createDailySeries = (endDate: string, length: number) =>
  Array.from({ length }, (_, offset) =>
    createDay(
      new Date(Date.parse(endDate) - offset * 86_400_000)
        .toISOString()
        .slice(0, 10),
      "codex",
      "gpt-6-luna",
      1,
      0
    )
  );

describe("AI usage dashboard", () => {
  it("renders totals and per-day averages together for each recent window", () => {
    const markup = renderToStaticMarkup(
      createElement(AiUsageDashboard, {
        snapshot: {
          data: dashboardProfile,
          refreshedAt: "2026-11-22T09:00:00+13:00",
        },
      })
    );

    const table = markup.split("<table ", 2)[1]?.split("</table>", 1)[0];

    expect(table).toBeDefined();
    expect(
      table?.replaceAll(/<[^<>]+>/gu, " ").replaceAll(/\s+/gu, " ")
    ).toContain(
      "Last 7 days 700 100 $14.00 $2.00 Last 30 days 3K 100 $60.00 $2.00 Last 90 days 9K 100 $180.00 $2.00"
    );
    expect(markup).toContain("Through 21 Nov 2026 (UTC)");
    expect(markup).toContain("Snapshot refreshed 21 Nov 2026");
    expect(markup).toMatch(/Tokens tracked.*Current subscriptions/u);
  });

  it("labels every month even when its first day has no usage", () => {
    const markup = renderToStaticMarkup(
      createElement(AiUsageDashboard, {
        snapshot: {
          data: dashboardProfile,
          refreshedAt: "2026-11-21T20:00:00Z",
        },
      })
    );

    const labels = Array.from(
      markup.matchAll(/--month-column:\d+">(?<label>[^<]+)</gu),
      (match) => match.groups?.label
    );

    expect(labels.join(" ")).toBe(
      "Dec Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov"
    );
  });

  it("keeps recorded usage visible when the snapshot date is invalid", () => {
    const markup = renderToStaticMarkup(
      createElement(AiUsageDashboard, {
        snapshot: { data: dashboardProfile, refreshedAt: "invalid" },
      })
    );

    expect(markup).toContain("Daily token usage");
    expect(markup).toContain("Most recent usage");
    expect(markup).not.toContain("Recent usage");
    expect(markup).not.toContain("Snapshot refreshed");
  });
});

describe("Tokscale analytics", () => {
  it("averages over calendar days through the snapshot's UTC date", () => {
    const contributions = [
      createDay("2026-11-22", "codex", "gpt-6-luna", 1000, 100),
      createDay("2026-11-21", "codex", "gpt-6-luna", 35, 7),
      createDay("2026-11-15", "codex", "gpt-6-luna", 35, 7),
      createDay("2026-11-14", "codex", "gpt-6-luna", 80, 16),
      createDay("2026-10-23", "codex", "gpt-6-luna", 150, 30),
      createDay("2026-10-22", "codex", "gpt-6-luna", 300, 60),
      createDay("2026-08-24", "codex", "gpt-6-luna", 300, 60),
      createDay("2026-08-23", "codex", "gpt-6-luna", 1000, 100),
    ];

    expect(
      summarizeRecentUsage(contributions, new Date("2026-11-22T09:00:00+13:00"))
    ).toStrictEqual([
      { days: 7, tokens: 70, cost: 14, dailyTokens: 10, dailyCost: 2 },
      { days: 30, tokens: 300, cost: 60, dailyTokens: 10, dailyCost: 2 },
      { days: 90, tokens: 900, cost: 180, dailyTokens: 10, dailyCost: 2 },
    ]);
  });

  it("builds a year calendar with Sunday-first weeks and empty-day gaps", () => {
    const calendar = buildCalendar([
      createDay("2026-10-13", "opencode", "gpt-6-luna", 20, 0.1, 2),
      createDay("2026-10-11", "codex", "gpt-6-luna", 40, 0.2, 8),
    ]);

    const cells = calendar.flat();
    const finalDay = cells.find((day) => day?.date === "2026-10-13");
    const indexBeforeGap = cells.findIndex((day) => day?.date === "2026-10-11");

    expect(calendar).toHaveLength(53);
    expect(calendar.every((week) => week.length === 7)).toBe(true);
    expect(finalDay).toMatchObject({ tokens: 20, intensity: 2 });
    expect(cells[indexBeforeGap + 1]).toBeNull();
    expect(
      latestUsageDay([
        createDay("2026-10-13", "opencode", "gpt-6-luna", 20, 0.1, 2),
        createDay("2026-10-11", "codex", "gpt-6-luna", 40, 0.2, 8),
      ])?.date
    ).toBe("2026-10-13");
  });

  // 2027-01-02 is a Saturday, 2027-01-03 a Sunday; 2024 spans February 29.
  it.each([
    ["2027-01-02", "2026-01-03", 6],
    ["2027-01-03", "2026-01-04", 0],
    ["2024-03-15", "2023-03-17", 5],
  ])(
    "counts only the 365 days ending %s",
    (endDate, firstDate, leadingNulls) => {
      // Reordered so the window cannot depend on input order.
      const series = createDailySeries(endDate, 371).toSorted((left, right) =>
        left.date.slice(8).localeCompare(right.date.slice(8))
      );

      const calendar = buildCalendar(series);
      const cells = calendar.flat();
      const populated = cells.filter((day) => day !== null);

      expect(calendar.map((week) => week.length)).toStrictEqual(
        Array.from({ length: 53 }, () => 7)
      );
      expect(cells.findIndex((day) => day !== null)).toBe(leadingNulls);
      expect(populated).toHaveLength(365);
      expect(populated.reduce((total, day) => total + day.tokens, 0)).toBe(365);
      expect([populated[0]?.date, populated.at(-1)?.date]).toStrictEqual([
        firstDate,
        endDate,
      ]);
    }
  );

  it("drops sparse usage before the cutoff and keeps the first day", () => {
    const cells = buildCalendar([
      createDay("2027-01-02", "codex", "gpt-6-luna", 1, 0),
      createDay("2026-01-02", "codex", "gpt-6-luna", 100, 0),
      createDay("2026-01-03", "codex", "gpt-6-luna", 10, 0),
    ]).flat();

    expect(
      cells.filter((day) => day !== null).map((day) => day.date)
    ).toStrictEqual(["2026-01-03", "2027-01-02"]);
    expect(cells[7]).toBeNull();
  });

  it("clamps Tokscale intensity to the five contribution levels", () => {
    expect(toHeatmapLevel(-2)).toBe(0);
    expect(toHeatmapLevel(2.2)).toBe(2);
    expect(toHeatmapLevel(9)).toBe(4);
  });

  it("ranks harnesses and models by their aggregated token counts", () => {
    const contributions = [
      createDay("2026-10-12", "codex", "gpt-6-luna", 40, 0.2),
      createDay("2026-10-13", "opencode", "gpt-5.6-luna", 80, 0.3),
      createDay("2026-10-13", "codex", "gpt-6-luna", 20, 0.1),
    ];

    const harnesses = summarizeHarnesses(contributions);

    expect(
      harnesses.map(({ client, tokens, messages }) => ({
        client,
        tokens,
        messages,
      }))
    ).toStrictEqual([
      { client: "opencode", tokens: 80, messages: 1 },
      { client: "codex", tokens: 60, messages: 2 },
    ]);
    expect(harnesses[1]?.cost).toBeCloseTo(0.3);

    const models = summarizeModels(contributions);

    expect(
      models.map(({ model, tokens }) => ({ model, tokens }))
    ).toStrictEqual([
      { model: "gpt-5.6-luna", tokens: 80 },
      { model: "gpt-6-luna", tokens: 60 },
    ]);
    expect(models[1]?.cost).toBeCloseTo(0.3);
  });

  it("decodes and validates Tokscale data at the provider boundary", async () => {
    const decoded = await Effect.runPromise(
      Effect.flatMap(
        Schema.decodeUnknownEffect(Schema.Json)({
          stats: {
            totalTokens: 40,
            totalCost: 0.2,
            inputTokens: 0,
            outputTokens: 0,
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
            reasoningTokens: 0,
            submissionCount: 1,
            activeDays: 1,
            sessionCount: 1,
          },
          updatedAt: "2026-10-13T00:00:00.000Z",
          modelUsage: [
            { model: "gpt-6-luna", tokens: 40, cost: 0.2, percentage: 100 },
          ],
          contributions: [
            createDay("2026-10-13", "codex", "gpt-6-luna", 40, 0.2),
          ],
        }),
        decodeTokscaleResponse
      )
    );

    expect(decoded.stats.totalTokens).toBe(40);

    await Promise.all(
      ["invalid", "2026-13-01", "2026-02-30", "2026-1-02"].map(async (date) => {
        await expect(
          Effect.runPromise(
            Schema.decodeUnknownEffect(TokscaleProfileSchema)({
              ...decoded,
              contributions: [createDay(date, "codex", "gpt-6-luna", 40, 0.2)],
            })
          )
        ).rejects.toThrow(/date/u);
      })
    );

    expect(decoded.contributions[0]?.clients[0]?.client).toBe("codex");
    await expect(
      Effect.runPromise(
        decodeTokscaleResponse({ stats: {}, contributions: [] })
      )
    ).rejects.toMatchObject({ _tag: "TokscaleRequestError" });
  });
});
