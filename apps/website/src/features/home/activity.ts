import { Effect } from "effect";

import type { AppEnv } from "@/env";
import { loadTokscale } from "@/features/ai-usage/snapshot";
import type { TokscaleSnapshot } from "@/features/ai-usage/snapshot";
import { loadContributions } from "@/features/open-source/contributions";
import type { ContributionRepository } from "@/features/open-source/contributions";
import { isVisiblePullRequest } from "@/features/open-source/visibility";
import { loadPackages } from "@/features/packages/packages";
import type { PackagesData } from "@/features/packages/packages";

type TokscaleStats = TokscaleSnapshot["data"]["stats"];

interface ActivitySources {
  readonly repositories: readonly Pick<
    ContributionRepository,
    "pullRequests"
  >[];
  readonly packages: readonly Pick<
    PackagesData["packages"][number],
    "weeklyDownloads"
  >[];
  readonly usage: Pick<TokscaleStats, "activeDays" | "totalTokens"> | null;
}

/** Headline totals for the home page; `null` marks a source with no data. */
export interface ActivitySummary {
  readonly pullRequests: number | null;
  readonly packages: {
    readonly count: number;
    readonly weeklyDownloads: number;
  } | null;
  readonly usage: {
    readonly activeDays: number;
    readonly tokens: number;
  } | null;
}

/** Reduces the site's stored snapshots to the totals shown on the home page.
 * @param sources - Contribution, package, and AI usage data.
 * @returns One total per source, or `null` for an empty source.
 */
export const summarizeActivity = ({
  repositories,
  packages,
  usage,
}: ActivitySources): ActivitySummary => ({
  pullRequests:
    repositories.length === 0
      ? null
      : repositories.reduce(
          (total, repository) =>
            total +
            repository.pullRequests.filter(({ state }) =>
              isVisiblePullRequest(state)
            ).length,
          0
        ),
  packages:
    packages.length === 0
      ? null
      : {
          count: packages.length,
          weeklyDownloads: packages.reduce(
            (total, item) => total + item.weeklyDownloads,
            0
          ),
        },
  usage:
    usage === null
      ? null
      : { activeDays: usage.activeDays, tokens: usage.totalTokens },
});

/** Loads the home page totals from the stored snapshots. */
export const loadActivity = Effect.fn("loadActivity")(function* loadActivity(
  bindings?: AppEnv
) {
  const [repositories, packages, tokscale] = yield* Effect.all(
    [
      loadContributions(bindings),
      loadPackages(bindings),
      loadTokscale(bindings),
    ],
    { concurrency: "unbounded" }
  );

  return summarizeActivity({
    repositories,
    packages: packages.packages,
    usage: tokscale?.data.stats ?? null,
  });
});
