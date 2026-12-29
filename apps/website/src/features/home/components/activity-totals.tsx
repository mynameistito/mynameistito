import { Link } from "@tanstack/react-router";

import { compactTokens } from "@/features/ai-usage/format";
import type { ActivitySummary } from "@/features/home/activity";

/** Renders the headline totals linking to their full pages.
 * @returns The totals, or nothing when no source has data.
 */
export const ActivityTotals = ({
  pullRequests,
  packages,
  usage,
}: ActivitySummary) => {
  const totals = [
    pullRequests !== null && {
      detail: "pull requests to other people's projects",
      label: "Open source",
      to: "/open-source",
      value: pullRequests.toLocaleString("en-US"),
    },
    packages !== null && {
      detail: `weekly downloads across ${packages.count} npm packages`,
      label: "Packages",
      to: "/packages",
      value: packages.weeklyDownloads.toLocaleString("en-US"),
    },
    usage !== null && {
      detail: `AI tokens tracked over ${usage.activeDays.toLocaleString("en-US")} active days`,
      label: "AI usage",
      to: "/ai",
      value: compactTokens(usage.tokens),
    },
  ].filter((total) => total !== false);

  if (totals.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="activity-title">
      <h2 className="sr-only" id="activity-title">
        Activity
      </h2>
      <ul className="m-0 grid list-none gap-9 p-0 md:grid-cols-3 md:gap-16">
        {totals.map((total) => (
          <li className="grid content-start gap-2 text-copy" key={total.to}>
            <span className="text-stat font-bold">{total.value}</span>
            <span className="text-muted">{total.detail}</span>
            <Link className="link-accent" to={total.to}>
              {total.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
