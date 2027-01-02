import { Button } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  ChevronDown,
  ExternalLink,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
} from "lucide-react";
import { useMemo, useState } from "react";

import { PageOpening } from "@/components/page-opening";
import { SearchField } from "@/components/search-field";
import type {
  ContributionRepository,
  PullRequestState,
} from "@/features/open-source/contributions";
import { isVisiblePullRequest } from "@/features/open-source/visibility";

interface OpenSourceBrowserProps {
  readonly repositories: readonly ContributionRepository[];
}

const pullRequestStates = ["All", "Open", "Merged"] as const;
const collapsedPullRequestCount = 5;

type StateFilter = (typeof pullRequestStates)[number];

const matchesState = (state: PullRequestState, filter: StateFilter) =>
  filter === "All" ? isVisiblePullRequest(state) : state === filter;

const pullRequestStatus = {
  Open: { Icon: GitPullRequest, color: "text-pr-open" },
  Merged: { Icon: GitMerge, color: "text-pr-merged" },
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
  <ul className="m-0 grid list-none p-0">
    {pullRequests.map((pullRequest) => {
      const { Icon, color } = pullRequestStatus[pullRequest.state];

      return (
        <li key={pullRequest.number}>
          <a
            className="row grid-cols-[18px_minmax(0,1fr)] gap-x-3 py-2 sm:grid-cols-[18px_minmax(0,1fr)_auto]"
            href={pullRequest.url}
            rel="noreferrer"
            target="_blank"
          >
            <Icon
              aria-hidden="true"
              className={`translate-y-0.75 ${color}`}
              size={18}
            />
            <span className="wrap-anywhere">{pullRequest.title}</span>
            <span className="text-small text-muted tabular-nums max-sm:col-start-2">
              {pullRequest.state} #{pullRequest.number}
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
    <section aria-label={repository.repo} className="grid gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="m-0 text-section font-semibold wrap-anywhere">
          <a
            className="transition-colors hover:text-accent"
            href={repository.url}
            rel="noreferrer"
            target="_blank"
          >
            {repository.repo}
          </a>
        </h2>
        <p className="m-0 text-small text-muted">
          {repositoryTotals(repository)}
        </p>
      </div>
      <PullRequestList pullRequests={visiblePullRequests} />
      {hiddenCount > 0 && (
        <Button
          className="link-accent"
          onClick={() => {
            setIsExpanded(true);
          }}
          type="button"
        >
          Show {hiddenCount} more
        </Button>
      )}
    </section>
  );
};

const OtherRepository = ({
  isSearching,
  repository,
}: {
  readonly isSearching: boolean;
  readonly repository: ContributionRepository;
}) => {
  const [toggled, setToggled] = useState({ isOpen: false, isSearching: false });

  // Searching opens every match, until the visitor toggles one.
  const isOpen =
    toggled.isSearching === isSearching ? toggled.isOpen : isSearching;

  return (
    <Collapsible
      onOpenChange={(open) => {
        setToggled({ isOpen: open, isSearching });
      }}
      open={isOpen}
    >
      <CollapsibleTrigger className="row group w-[calc(100%+28px)] grid-cols-[minmax(0,1fr)_auto] items-center sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <span className="font-medium wrap-anywhere">{repository.repo}</span>
        <span className="text-small text-muted tabular-nums max-sm:order-last">
          {repositoryTotals(repository)}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="text-muted transition-transform group-data-open:rotate-180"
          size={18}
        />
      </CollapsibleTrigger>
      <CollapsiblePanel className="disclosure-panel -mx-3.5 px-3.5">
        <div className="grid gap-2 pb-5 sm:pl-4">
          <PullRequestList pullRequests={repository.pullRequests} />
          <a
            className="link-accent inline-flex items-center gap-1.5 text-small"
            href={repository.url}
            rel="noreferrer"
            target="_blank"
          >
            Open repository
            <ExternalLink aria-hidden="true" size={15} />
          </a>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
};

/** Displays searchable external repositories and Tito's pull requests.
 * @param repositories - GitHub contribution repositories to display.
 * @returns The interactive contribution browser.
 */
export const OpenSourceBrowser = ({ repositories }: OpenSourceBrowserProps) => {
  const [query, setQuery] = useState("");

  const [stateFilter, setStateFilter] = useState<StateFilter>("All");

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const filteredRepositories = useMemo(
    () =>
      repositories.flatMap((repository) => {
        const pullRequests = repository.pullRequests.filter((pullRequest) => {
          const matchesQuery =
            !normalizedQuery ||
            `${repository.name} ${repository.repo} ${pullRequest.title} ${pullRequest.number}`
              .toLowerCase()
              .includes(normalizedQuery);

          return matchesState(pullRequest.state, stateFilter) && matchesQuery;
        });

        return pullRequests.length > 0 ? [{ ...repository, pullRequests }] : [];
      }),
    [normalizedQuery, repositories, stateFilter]
  );

  const visiblePullRequestCount = filteredRepositories.reduce(
    (total, repository) => total + repository.pullRequests.length,
    0
  );

  const stateCount = (filter: StateFilter) =>
    repositories.reduce(
      (total, repository) =>
        total +
        repository.pullRequests.filter(({ state }) =>
          matchesState(state, filter)
        ).length,
      0
    );

  let emptyMessage =
    "No pull requests match the selected state. Try another state.";

  if (stateCount("All") === 0) {
    emptyMessage = "No pull requests to show right now.";
  } else if (isSearching) {
    emptyMessage = `No pull requests match “${query.trim()}”. Try another search or state.`;
  }

  const featuredRepositories = filteredRepositories.filter(
    (repository) => repository.featured
  );

  const otherRepositories = filteredRepositories.filter(
    (repository) => !repository.featured
  );

  return (
    <main className="grid gap-12 pt-4 lg:pt-0">
      <div className="grid gap-6">
        <PageOpening
          description="Contributions to the tools and communities I use."
          title="Open source"
        />
        <div className="flex flex-col gap-3 md:flex-row">
          <SearchField
            id="contribution-search"
            label="Search contributions"
            onChange={setQuery}
            placeholder="Search pull requests"
            value={query}
          />
          <SegmentedControl
            aria-label="Filter by state"
            className="segmented"
            onValueChange={(value) => {
              setStateFilter(
                pullRequestStates.find((state) => state === value) ?? "All"
              );
            }}
            value={stateFilter}
          >
            <SegmentedControlIndicator className="segmented-indicator" />
            {pullRequestStates.map((state) => (
              <SegmentedControlItem
                className="segmented-item max-sm:px-1.5"
                key={state}
                value={state}
              >
                {state}
                <span className="text-small text-muted tabular-nums">
                  {stateCount(state)}
                </span>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <output aria-live="polite" className="sr-only">
            {visiblePullRequestCount} of {stateCount("All")} pull requests
          </output>
        </div>
      </div>

      {filteredRepositories.length === 0 && (
        <p className="m-0 text-muted">{emptyMessage}</p>
      )}

      {featuredRepositories.map((repository) => (
        <FeaturedRepository
          key={repository.repo}
          repository={repository}
          showAll={isSearching}
        />
      ))}

      {otherRepositories.length > 0 && (
        <section
          aria-labelledby="other-repositories-title"
          className="grid gap-2"
        >
          <h2
            className="m-0 text-section font-semibold"
            id="other-repositories-title"
          >
            Other repositories
          </h2>
          <div>
            {otherRepositories.map((repository) => (
              <OtherRepository
                isSearching={isSearching}
                key={repository.repo}
                repository={repository}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
