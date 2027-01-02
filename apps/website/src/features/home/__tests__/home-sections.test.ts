import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { ActivityTotals } from "@/features/home/components/activity-totals";
import { SkyStage } from "@/features/home/components/sky-stage";

const paths = ["/ai", "/contact", "/open-source", "/packages", "/projects"];

describe("home page sections", () => {
  it.each([
    ["2026-12-30T01:42:30Z", "day", "2:42 pm"],
    ["2026-12-30T09:43:00Z", "night", "10:43 pm"],
  ])("server-renders the sky for %s", async (moment, phase, time) => {
    const html = await renderWithRouter(
      createElement(SkyStage, {
        renderedAt: Date.parse(moment),
        weather: null,
      }),
      paths
    );

    expect(html).toContain(`data-phase="${phase}"`);
    expect(html).toContain(`<time>${time}</time>`);
    expect(html).not.toContain("Open-Meteo");
  });

  it("shows a moon and stars instead of the sun at 9:11 pm in late December", async () => {
    const renderedAt = Date.parse("2026-12-30T21:11:00+13:00");

    const html = await renderWithRouter(
      createElement(SkyStage, {
        renderedAt,
        weather: {
          observedAt: renderedAt,
          condition: "clear",
          temperature: 22,
          windSpeed: 5,
        },
      }),
      paths
    );

    expect(html).toContain('class="sky-moon"');
    expect(html).toContain('class="sky-star"');
    expect(html).not.toContain('class="sky-sun"');
  });

  it("describes recent weather and drops a stale reading", async () => {
    const renderedAt = Date.parse("2026-12-30T01:42:30Z");

    const renderObservedAt = async (observedAt: number) =>
      await renderWithRouter(
        createElement(SkyStage, {
          renderedAt,
          weather: {
            observedAt,
            condition: "rain",
            temperature: 14.6,
            windSpeed: 20,
          },
        }),
        paths
      );

    const recent = await renderObservedAt(renderedAt - 60_000);
    const stale = await renderObservedAt(renderedAt - 4 * 3_600_000);

    expect(recent).toContain('data-weather="rain"');
    expect(recent).toContain("15° and raining");
    expect(stale).not.toContain("raining");
    expect(stale).not.toContain('data-weather="rain"');
  });

  it("shows only the totals that have data", async () => {
    const html = await renderWithRouter(
      createElement(ActivityTotals, {
        packages: { count: 17, weeklyDownloads: 3981 },
        pullRequests: null,
        usage: { activeDays: 307, tokens: 62_700_000_000 },
      }),
      paths
    );

    expect(html).toMatch(/href="\/packages".*3,981.*17 npm packages/su);
    expect(html).toMatch(/href="\/ai".*62\.7B.*307 active days/su);
    expect(html).not.toContain('href="/open-source"');
  });

  it.each([0, 3])(
    "labels %i as open and merged pull requests",
    async (pullRequests) => {
      const html = await renderWithRouter(
        createElement(ActivityTotals, {
          pullRequests,
          packages: null,
          usage: null,
        }),
        paths
      );

      expect(html).toMatch(
        new RegExp(
          `href="/open-source".*>${pullRequests}<.*open and merged pull requests`,
          "su"
        )
      );
    }
  );

  it("leaves the section out when nothing has data", async () => {
    const html = await renderWithRouter(
      createElement(ActivityTotals, {
        packages: null,
        pullRequests: null,
        usage: null,
      }),
      paths
    );

    expect(html).toBe("");
  });
});
