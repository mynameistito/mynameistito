import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AiUsageDashboard } from "@/features/ai-usage/components/dashboard";

describe("AI usage dashboard", () => {
  it("shows converted subscription prices above the usage empty state", () => {
    const markup = renderToStaticMarkup(
      createElement(AiUsageDashboard, { snapshot: null })
    );

    expect(markup).toMatch(/Current subscriptions.*Usage data is unavailable/u);
    expect(markup).not.toMatch(/queued|updating|check back/iu);
    expect(markup).toContain(
      '$140.51 USD per month total. Last updated <time dateTime="2026-11-27T05:41:06Z">27 Nov 2026</time>.'
    );
    expect(markup).toContain("Google AI");
    expect(markup).toMatch(
      /PRO100<.*\$87\.82 USD\/month.*PRO<.*\$19\.76 USD\/month.*Premium<.*\$32\.93 USD\/month/u
    );
  });

  it("labels each recorded day with its tokens and cost", () => {
    const today = new Date().toISOString();

    const markup = renderToStaticMarkup(
      createElement(AiUsageDashboard, {
        snapshot: {
          data: {
            contributions: [
              {
                date: today.slice(0, 10),
                intensity: 4,
                clients: [],
                tokenBreakdown: {
                  cacheRead: 0,
                  cacheWrite: 0,
                  input: 1250,
                  output: 0,
                  reasoning: 0,
                },
                totals: { cost: 0.42, messages: 1, tokens: 1250 },
              },
            ],
            modelUsage: [],
            stats: {
              activeDays: 1,
              cacheReadTokens: 0,
              cacheWriteTokens: 0,
              inputTokens: 1250,
              outputTokens: 0,
              reasoningTokens: 0,
              sessionCount: 1,
              submissionCount: 1,
              totalCost: 0.42,
              totalTokens: 1250,
            },
            updatedAt: today,
          },
          refreshedAt: today,
        },
      })
    );

    expect(markup).toMatch(/aria-label="[^"]*: 1,250 tokens, \$0\.42"/u);
  });
});
