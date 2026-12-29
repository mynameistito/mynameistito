import { useHydrated } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { PageOpening } from "@/components/page-opening";
import { profile } from "@/domain/profile";
import {
  buildCalendar,
  latestUsageDay,
  summarizeHarnesses,
  summarizeModels,
  summarizeRecentUsage,
} from "@/features/ai-usage/analytics";
import type { CalendarDay, CalendarWeek } from "@/features/ai-usage/analytics";
import { compactTokens } from "@/features/ai-usage/format";
import type { TokscaleSnapshot } from "@/features/ai-usage/snapshot";

const numberFormat = new Intl.NumberFormat("en-US");

const currencyFormat = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 2,
  style: "currency",
});

const subscriptionsUpdatedAt = "2026-11-27T05:41:06Z";
const subscriptionsUpdatedDate = new Date(subscriptionsUpdatedAt);

const subscriptionDateOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
} as const;

const subscriptionUtcDate = new Intl.DateTimeFormat("en-NZ", {
  ...subscriptionDateOptions,
  timeZone: "UTC",
}).format(subscriptionsUpdatedDate);

const subscriptionLocalDate = new Intl.DateTimeFormat(
  undefined,
  subscriptionDateOptions
).format(subscriptionsUpdatedDate);

const subscriptions = [
  { name: "ChatGPT", plan: "PRO100", monthlyNzd: 160 },
  { name: "Google AI", plan: "PRO", monthlyNzd: 36 },
  { name: "Grok", plan: "Premium", monthlyNzd: 60 },
] as const;

const totalMonthlyNzd = subscriptions.reduce(
  (total, { monthlyNzd }) => total + monthlyNzd,
  0
);

// Reserve Bank of New Zealand reference rate for 20 November 2026.
const usdPerNzd = 0.54885;

const dateFormat = new Intl.DateTimeFormat("en-NZ", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const monthFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});

const refreshedDateFormat = new Intl.DateTimeFormat("en-NZ", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const formatDate = (value: string): string =>
  dateFormat.format(new Date(`${value.slice(0, 10)}T00:00:00.000Z`));

const dayMs = 24 * 60 * 60 * 1000;

const monthLabels = (weeks: readonly CalendarWeek[]) => {
  const days = weeks.flat();
  const anchorIndex = days.findIndex((day) => day !== null);
  const anchor = days[anchorIndex];

  if (!anchor) {
    return [];
  }

  // Days without usage are null, so dates are counted from a recorded day.
  const start =
    Date.parse(`${anchor.date}T00:00:00.000Z`) - anchorIndex * dayMs;

  const lastIndex = days.findLastIndex((day) => day !== null);

  return days.slice(0, lastIndex + 1).flatMap((_, index) => {
    const date = new Date(start + index * dayMs);

    return date.getUTCDate() === 1
      ? [{ label: monthFormat.format(date), week: Math.floor(index / 7) }]
      : [];
  });
};

const DashboardSection = ({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: ReactNode;
  readonly children: ReactNode;
}) => (
  <section className="split-row">
    <div className="grid content-start gap-2.5">
      <h2 className="m-0 text-section font-bold">{title}</h2>
      <p className="m-0 max-w-xs text-muted">{description}</p>
    </div>
    <div className="min-w-0">{children}</div>
  </section>
);

const RecentUsage = ({
  contributions,
  refreshedAt,
}: {
  readonly contributions: NonNullable<TokscaleSnapshot>["data"]["contributions"];
  readonly refreshedAt: Date;
}) => {
  const periods = summarizeRecentUsage(contributions, refreshedAt);

  if (periods.length === 0) {
    return null;
  }

  return (
    <DashboardSection
      description={
        <>
          Through {refreshedDateFormat.format(refreshedAt)} (UTC). Daily
          averages include days with no recorded usage. Spend is estimated in
          USD.
        </>
      }
      title="Recent usage"
    >
      <div className="overflow-x-auto">
        <table
          aria-label="Recent AI usage"
          className="w-full min-w-[560px] table-fixed text-right text-copy tabular-nums"
        >
          <thead className="text-muted">
            <tr>
              <th className="py-3 text-left font-normal" scope="col">
                Period
              </th>
              <th className="py-3 font-normal" scope="col">
                Tokens
              </th>
              <th className="py-3 font-normal" scope="col">
                Tokens/day
              </th>
              <th className="py-3 font-normal" scope="col">
                Spend
              </th>
              <th className="py-3 font-normal" scope="col">
                Spend/day
              </th>
            </tr>
          </thead>
          <tbody>
            {periods.map(({ days, tokens, cost, dailyTokens, dailyCost }) => (
              <tr key={days}>
                <th className="py-3 text-left font-semibold" scope="row">
                  Last {days} days
                </th>
                <td className="py-3">{compactTokens(tokens)}</td>
                <td className="py-3">{compactTokens(dailyTokens)}</td>
                <td className="py-3">{currencyFormat.format(cost)}</td>
                <td className="py-3">{currencyFormat.format(dailyCost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardSection>
  );
};

const ActivityCalendar = ({
  contributions,
}: {
  readonly contributions: NonNullable<TokscaleSnapshot>["data"]["contributions"];
}) => {
  const weeks = buildCalendar(contributions);
  const labels = monthLabels(weeks);

  const calendarDays = weeks
    .flat()
    .filter((day): day is CalendarDay => day !== null);

  const count = calendarDays.reduce((total, day) => total + day.tokens, 0);
  const activeDays = calendarDays.filter((day) => day.tokens > 0).length;

  return (
    <section className="grid min-w-0 gap-4.5">
      <h2 className="m-0 text-section font-bold">Daily token usage</h2>
      <p className="m-0 text-muted">
        {compactTokens(count)} tokens across {numberFormat.format(activeDays)}{" "}
        active days in the last year
      </p>
      <div className="grid gap-2 overflow-x-auto">
        <div aria-hidden="true" className="tokscale-month-labels">
          {labels.map((month) => (
            <span
              key={`${month.label}-${month.week}`}
              style={{ "--month-column": month.week + 1 }}
            >
              {month.label}
            </span>
          ))}
        </div>
        <figure
          aria-label="Daily Tokscale token usage over the last year"
          className="tokscale-heatmap m-0"
        >
          {weeks.map((week, weekIndex) => (
            <span className="tokscale-heatmap-week" key={weekIndex}>
              {week.map((day, dayIndex) => (
                <span
                  aria-hidden={!day}
                  aria-label={
                    day
                      ? `${formatDate(day.date)}: ${numberFormat.format(day.tokens)} tokens`
                      : undefined
                  }
                  className="tokscale-heatmap-day"
                  data-level={day?.intensity ?? 0}
                  key={`${weekIndex}-${dayIndex}`}
                  role={day ? "img" : undefined}
                />
              ))}
            </span>
          ))}
        </figure>
      </div>
      <div className="flex items-center gap-1.5 text-caption text-muted">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span
            aria-hidden="true"
            className="tokscale-heatmap-day size-4"
            data-level={level}
            key={level}
          />
        ))}
        <span>More</span>
      </div>
    </section>
  );
};

const UsageRanking = ({
  title,
  description,
  rows,
}: {
  readonly title: string;
  readonly description: string;
  readonly rows: readonly {
    readonly label: string;
    readonly tokens: number;
    readonly cost: number;
  }[];
}) => {
  const maxTokens = Math.max(...rows.map((row) => row.tokens), 1);

  return (
    <DashboardSection description={description} title={title}>
      {rows.length ? (
        <ol className="m-0 grid list-none gap-4.5 p-0">
          {rows.map((row) => (
            <li
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1.5 text-lg tabular-nums lg:grid-cols-[170px_minmax(0,1fr)_5rem_7rem] lg:gap-x-6"
              key={row.label}
            >
              <span className="truncate font-semibold">{row.label}</span>
              <span
                aria-hidden="true"
                className="share-bar h-5 max-lg:order-last max-lg:col-span-full"
                style={{ "--share": `${(row.tokens / maxTokens) * 100}%` }}
              />
              <span className="text-right">{compactTokens(row.tokens)}</span>
              <span className="text-right text-muted">
                {currencyFormat.format(row.cost)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="m-0 text-lead text-muted">
          No breakdown is available yet.
        </p>
      )}
    </DashboardSection>
  );
};

const SubscriptionUpdatedTime = () => {
  const hydrated = useHydrated();

  return (
    <time dateTime={subscriptionsUpdatedAt}>
      {hydrated ? subscriptionLocalDate : subscriptionUtcDate}
    </time>
  );
};

const CurrentSubscriptions = () => (
  <DashboardSection
    description={
      <>
        {currencyFormat.format(totalMonthlyNzd * usdPerNzd)} USD per month
        total. Last updated <SubscriptionUpdatedTime />.
      </>
    }
    title="Current subscriptions"
  >
    <ul className="m-0 grid list-none gap-7 p-0 text-lg">
      {subscriptions.map(({ name, plan, monthlyNzd }) => (
        <li
          className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem]"
          key={name}
        >
          <span className="font-semibold">{name}</span>
          <span className="text-muted max-sm:order-last">{plan}</span>
          <span className="text-right">
            {currencyFormat.format(monthlyNzd * usdPerNzd)} USD/month
          </span>
        </li>
      ))}
    </ul>
  </DashboardSection>
);

const LifetimeTotal = ({
  label,
  value,
  detail,
}: {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
}) => (
  <div className="grid content-start gap-2 text-copy text-muted">
    <dt>{label}</dt>
    <dd className="m-0 grid gap-2">
      <span className="text-total font-bold wrap-anywhere text-text">
        {value}
      </span>
      {detail}
    </dd>
  </div>
);

const DashboardOpening = () => (
  <PageOpening
    description="A year-view of the models and coding harnesses behind my daily work."
    title="Tokens at work"
  />
);

/** Renders AI usage and current subscriptions.
 * @returns The dashboard with an empty state when usage data is unavailable.
 */
export const AiUsageDashboard = ({
  snapshot,
}: {
  readonly snapshot: TokscaleSnapshot | null;
}) => {
  if (!snapshot) {
    return (
      <main className="page-shell pb-18 md:pb-24">
        <DashboardOpening />
        <div className="grid gap-14 md:gap-22">
          <CurrentSubscriptions />
          <DashboardSection
            description="The next Tokscale snapshot has been queued. Please check back shortly."
            title="Usage data is updating"
          >
            {null}
          </DashboardSection>
        </div>
      </main>
    );
  }

  const { data } = snapshot;
  const harnesses = summarizeHarnesses(data.contributions);
  const models = summarizeModels(data.contributions);
  const latestDay = latestUsageDay(data.contributions);
  const latestUpdate = new Date(snapshot.refreshedAt);
  const [topModel] = models;

  return (
    <main className="page-shell pb-18 md:pb-24">
      <DashboardOpening />

      <div className="grid gap-14 md:gap-22">
        <section aria-label="Lifetime usage summary">
          <dl className="m-0 grid gap-9 md:grid-cols-3 md:gap-10 lg:gap-16">
            <LifetimeTotal
              detail={`${numberFormat.format(data.stats.activeDays)} active days`}
              label="Tokens tracked"
              value={compactTokens(data.stats.totalTokens)}
            />
            <LifetimeTotal
              detail={`Across ${numberFormat.format(data.stats.sessionCount)} sessions`}
              label="Estimated spend"
              value={currencyFormat.format(data.stats.totalCost)}
            />
            <LifetimeTotal
              detail={
                topModel === undefined
                  ? "Model totals are not available"
                  : `${compactTokens(topModel.tokens)} tokens tracked`
              }
              label="Top model"
              value={topModel?.model ?? "No model data"}
            />
          </dl>
        </section>

        <ActivityCalendar contributions={data.contributions} />
        <RecentUsage
          contributions={data.contributions}
          refreshedAt={latestUpdate}
        />
        <UsageRanking
          description="Token totals and estimated spend by tool."
          rows={harnesses.slice(0, 5).map((item) => ({
            label: item.client,
            tokens: item.tokens,
            cost: item.cost,
          }))}
          title="Favorite harnesses"
        />
        <UsageRanking
          description="Models ranked by total tokens recorded."
          rows={models.slice(0, 5).map((item) => ({
            label: item.model,
            tokens: item.tokens,
            cost: item.cost,
          }))}
          title="Favorite models"
        />
        <CurrentSubscriptions />

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-muted">
          <p className="m-0">
            {latestDay
              ? `Most recent usage: ${formatDate(latestDay.date)}.`
              : "No daily usage recorded."}
            {Number.isFinite(latestUpdate.getTime()) &&
              ` Snapshot refreshed ${refreshedDateFormat.format(latestUpdate)}.`}
          </p>
          <a
            className="link-accent"
            href={`https://tokscale.ai/u/${encodeURIComponent(profile.tokscale)}`}
            rel="noreferrer"
            target="_blank"
          >
            Tokscale profile
          </a>
        </div>
      </div>
    </main>
  );
};
