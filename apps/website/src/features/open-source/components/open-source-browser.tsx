import {
  ExternalLink,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";

import { PageOpening } from "@/components/page-opening";
import type {
  ContributionRepository,
  PullRequestState,
} from "@/features/open-source/contributions";

interface OpenSourceBrowserProps {
  readonly repositories: readonly ContributionRepository[];
}

const pullRequestStates = ["All", "Open", "Merged", "Closed"] as const;
const collapsedPullRequestCount = 5;

const pullRequestStatus = {
  Open: { Icon: GitPullRequest, color: "text-pr-open" },
  Merged: { Icon: GitMerge, color: "text-accent" },
  Closed: { Icon: GitPullRequestClosed, color: "text-muted" },
} satisfies Record<
  PullRequestState,
  { readonly Icon: typeof GitPullRequest; readonly color: string }
>;

const repositoryTotals = ({ pullRequests, stars }: ContributionRepository) =>
  `${stars.toLocaleString("en-US")} ${stars === 1 ? "star" : "stars"}, ${pullRequests.length} ${pullRequests.length === 1 ? "PR" : "PRs"}`;

const PullRequestList = ({
  pullRequests,
}: Pick<ContributionRepository, "pullRequests">) => (
  <ul className="m-0 grid list-none gap-3.5 p-0">
    {pullRequests.map((pullRequest) => {
      const { Icon, color } = pullRequestStatus[pullRequest.state];

      return (
        <li key={pullRequest.number}>
          <a
            className="group grid grid-cols-[20px_minmax(0,1fr)] items-baseline gap-x-4 sm:grid-cols-[20px_minmax(0,1fr)_auto_4rem] sm:gap-x-5"
            href={pullRequest.url}
            rel="noreferrer"
            target="_blank"
          >
            <Icon
              aria-hidden="true"
              className={`translate-y-1 self-start ${color}`}
              size={20}
            />
            <span className="text-lg wrap-anywhere transition-colors group-hover:text-accent">
              {pullRequest.title}
            </span>
            <span className="col-start-2 text-muted sm:col-start-auto sm:text-right">
              {pullRequest.state}
              <span className="sm:hidden"> #{pullRequest.number}</span>
            </span>
            <span className="hidden text-right text-muted sm:block">
              #{pullRequest.number}
            </span>
          </a>
        </li>
      );
    })}
  </ul>
);

const FeaturedRepository = ({
  repository,
  showAll,
}: {
  readonly repository: ContributionRepository;
  readonly showAll: boolean;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { pullRequests } = repository;

  const visiblePullRequests =
    showAll || isExpanded
      ? pullRequests
      : pullRequests.slice(0, collapsedPullRequestCount);

  const hiddenCount = pullRequests.length - visiblePullRequests.length;

  return (
    <section aria-label={repository.repo} className="split-row">
      <div className="grid content-start gap-2.5">
        <h2 className="m-0 text-section font-bold wrap-anywhere">
          <a
            className="transition-colors hover:text-accent"
            href={repository.url}
            rel="noreferrer"
            target="_blank"
          >
            {repository.name}
          </a>
        </h2>
        <p className="m-0 text-muted">
          <span className="block wrap-anywhere">{repository.repo}</span>
          {repositoryTotals(repository)}
        </p>
      </div>
      <div className="grid content-start gap-3.5">
        <PullRequestList pullRequests={visiblePullRequests} />
        {hiddenCount > 0 && (
          <button
            className="link-accent"
            onClick={() => {
              setIsExpanded(true);
            }}
            type="button"
          >
            Show {hiddenCount} more
          </button>
        )}
      </div>
    </section>
  );
};

const OtherRepositories = ({
  isSearching,
  repositories,
}: {
  readonly isSearching: boolean;
  readonly repositories: readonly ContributionRepository[];
}) => (
  <section aria-labelledby="other-repositories-title" className="grid gap-7">
    <h2 className="m-0 text-section font-bold" id="other-repositories-title">
      Other repositories
    </h2>
    <div className="grid gap-x-12 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
      {repositories.map((repository) => (
        <details
          className="contribution-details group"
          key={repository.repo}
          open={isSearching}
        >
          <summary className="grid cursor-pointer list-none gap-0.5 [&::-webkit-details-marker]:hidden">
            <span className="text-name font-semibold wrap-anywhere transition-colors group-open:text-accent hover:text-accent">
              {repository.name}
            </span>
            <span className="wrap-anywhere text-muted">{repository.repo}</span>
            <span className="text-muted">{repositoryTotals(repository)}</span>
          </summary>
          <div className="grid gap-5 pt-5 pb-3">
            <PullRequestList pullRequests={repository.pullRequests} />
            <a
              className="link-accent inline-flex items-center gap-1.5"
              href={repository.url}
              rel="noreferrer"
              target="_blank"
            >
              Open repository
              <ExternalLink aria-hidden="true" size={16} />
            </a>
          </div>
        </details>
      ))}
    </div>
  </section>
);

/** Displays searchable external repositories and Tito's pull requests.
 * @param repositories - GitHub contribution repositories to display.
 * @returns The interactive contribution browser.
 */
export const OpenSourceBrowser = ({ repositories }: OpenSourceBrowserProps) => {
  const [query, setQuery] = useState("");

  const [stateFilter, setStateFilter] =
    useState<(typeof pullRequestStates)[number]>("All");

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const filteredRepositories = useMemo(
    () =>
      repositories.flatMap((repository) => {
        const pullRequests = repository.pullRequests.filter((pullRequest) => {
          const matchesState =
            stateFilter === "All" || pullRequest.state === stateFilter;

          const matchesQuery =
            !normalizedQuery ||
            `${repository.name} ${repository.repo} ${pullRequest.title} ${pullRequest.number}`
              .toLowerCase()
              .includes(normalizedQuery);

          return matchesState && matchesQuery;
        });

        return pullRequests.length > 0 ? [{ ...repository, pullRequests }] : [];
      }),
    [normalizedQuery, repositories, stateFilter]
  );

  const visiblePullRequestCount = filteredRepositories.reduce(
    (total, repository) => total + repository.pullRequests.length,
    0
  );

  const stateCount = (state: (typeof pullRequestStates)[number]) =>
    repositories.reduce(
      (total, repository) =>
        total +
        repository.pullRequests.filter(
          (pullRequest) => state === "All" || pullRequest.state === state
        ).length,
      0
    );

  const featuredRepositories = filteredRepositories.filter(
    (repository) => repository.featured
  );

  const otherRepositories = filteredRepositories.filter(
    (repository) => !repository.featured
  );

  return (
    <main className="page-shell pb-18 md:pb-28">
      <PageOpening
        description="Contributions to the tools and communities I use."
        title="Open source"
      />

      <div className="grid gap-14 md:gap-22">
        <fieldset className="m-0 grid min-w-0 grid-cols-2 gap-x-6 gap-y-8 border-0 p-0 md:grid-cols-4 md:gap-16">
          <legend className="sr-only">Filter by state</legend>
          {pullRequestStates.map((state) => (
            <button
              aria-pressed={stateFilter === state}
              className="group grid justify-items-start gap-1 text-left"
              key={state}
              onClick={() => {
                setStateFilter(state);
              }}
              type="button"
            >
              <span className="text-stat font-bold transition-colors group-hover:text-accent group-aria-pressed:text-accent">
                {stateCount(state)}
              </span>
              <span className="text-copy text-muted">
                {state === "All" ? "All pull requests" : state}
              </span>
            </button>
          ))}
        </fieldset>

        <div>
          <label className="field" htmlFor="contribution-search">
            Search contributions
            <input
              autoComplete="off"
              className="field-input field-input-with-icon"
              id="contribution-search"
              onChange={(event) => {
                setQuery(event.currentTarget.value);
              }}
              placeholder="Pull request or repository"
              type="search"
              value={query}
            />
            <Search aria-hidden="true" className="field-icon" size={18} />
          </label>
          <output aria-live="polite" className="sr-only">
            {visiblePullRequestCount} of {stateCount("All")} pull requests
          </output>
        </div>

        {filteredRepositories.length === 0 && (
          <p className="m-0 text-lead text-muted">
            {isSearching
              ? `No pull requests match “${query.trim()}”. Try another search or state.`
              : "No pull requests match the selected state. Try another state."}
          </p>
        )}

        {featuredRepositories.map((repository) => (
          <FeaturedRepository
            key={repository.repo}
            repository={repository}
            showAll={isSearching}
          />
        ))}

        {otherRepositories.length > 0 && (
          <OtherRepositories
            isSearching={isSearching}
            repositories={otherRepositories}
          />
        )}
      </div>
    </main>
  );
};
