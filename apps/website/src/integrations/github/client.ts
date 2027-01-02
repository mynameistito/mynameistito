import { credentials } from "@distilled.cloud/github";
import type { GithubOpContext } from "@distilled.cloud/github";
import { Unauthorized } from "@distilled.cloud/github/Errors";
import * as repos from "@distilled.cloud/github/repos";
import { Context, Effect, Layer, Redacted, Schema } from "effect";
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpClientResponse,
} from "effect/http";

import type { GitHubSearchRateLimitBinding } from "@/env";
import { GitHubRequestError } from "@/integrations/github/errors";

export { GitHubRequestError } from "@/integrations/github/errors";

const githubUserAgent = "portfolio-website";

interface GitHubLayerConfig {
  readonly username: string;
  readonly token?: Redacted.Redacted;
  readonly searchRateLimiter?: GitHubSearchRateLimitBinding;
}

const getSearchRateLimitKey = async (
  rateLimitBinding: GitHubSearchRateLimitBinding | undefined,
  token: Redacted.Redacted | undefined
): Promise<string | undefined> => {
  if (rateLimitBinding === undefined) {
    return undefined;
  }

  if (token === undefined) {
    return "unauthenticated";
  }

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(Redacted.value(token))
  );

  return `authenticated:${[...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")}`;
};

const runGitHubSdk = <A, E>(
  httpClient: HttpClient.HttpClient,
  token: string,
  operation: Effect.Effect<A, E, GithubOpContext>
) =>
  Effect.provide(
    operation,
    Layer.mergeAll(
      Layer.succeed(HttpClient.HttpClient, httpClient),
      credentials({ token: Redacted.make(token), userAgent: githubUserAgent })
    )
  ).pipe(
    Effect.mapError(
      (cause) => new GitHubRequestError({ operation: "rest", cause })
    )
  );

/** GitHub repository record needed by the website. */
export interface Repository {
  readonly name: string;
  readonly full_name: string;
  readonly html_url: string;
  readonly description: string | null;
  readonly language?: string | null;
  readonly homepage?: string | null;
  readonly archived: boolean;
  readonly fork: boolean;
  readonly private: boolean;
  readonly owner_avatar_url: string;
}

/** Pull-request search result fields used by the contribution browser. */
export interface PullRequestSearchItem {
  readonly title: string;
  readonly number: number;
  readonly state: string;
  readonly html_url: string;
  readonly repository_url: string;
  readonly pull_request?: { readonly merged_at?: string | null };
}

/** GitHub profile and rolling-year contribution data used by the footer preview. */
export interface Profile {
  readonly name: string;
  readonly handle: string;
  readonly avatarUrl: string;
  readonly followers: number;
  readonly following: number;
  readonly totalContributions: number;
  readonly weeks: readonly (readonly number[])[];
  readonly organizations: readonly {
    readonly name: string;
    readonly avatarUrl: string;
  }[];
}

const RepositorySchema = Schema.Struct({
  name: Schema.String,
  full_name: Schema.String,
  html_url: Schema.String,
  description: Schema.NullOr(Schema.String),
  language: Schema.optional(Schema.NullOr(Schema.String)),
  homepage: Schema.optional(Schema.NullOr(Schema.String)),
  archived: Schema.Boolean,
  fork: Schema.Boolean,
  private: Schema.Boolean,
  owner: Schema.Struct({ avatar_url: Schema.String }),
});

const SearchItemSchema = Schema.Struct({
  title: Schema.String,
  number: Schema.Int,
  state: Schema.String,
  html_url: Schema.String,
  repository_url: Schema.String,
  pull_request: Schema.optional(
    Schema.Struct({ merged_at: Schema.optional(Schema.NullOr(Schema.String)) })
  ),
});

const SearchResponseSchema = Schema.Struct({
  total_count: Schema.Int,
  incomplete_results: Schema.optional(Schema.Boolean),
  items: Schema.Array(SearchItemSchema),
});

const RepositoryDetailSchema = Schema.Struct({
  full_name: Schema.String,
  stargazers_count: Schema.Int,
  owner: Schema.Struct({ avatar_url: Schema.String }),
});

const ContributionLevelSchema = Schema.Literals([
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
]);

const GitHubProfileResponseSchema = Schema.Struct({
  data: Schema.Struct({
    user: Schema.NullOr(
      Schema.Struct({
        login: Schema.String,
        name: Schema.NullOr(Schema.String),
        avatarUrl: Schema.String,
        followers: Schema.Struct({ totalCount: Schema.Int }),
        following: Schema.Struct({ totalCount: Schema.Int }),
        organizations: Schema.Struct({
          nodes: Schema.Array(
            Schema.Struct({ login: Schema.String, avatarUrl: Schema.String })
          ),
        }),
        contributionsCollection: Schema.Struct({
          contributionCalendar: Schema.Struct({
            totalContributions: Schema.Int,
            weeks: Schema.Array(
              Schema.Struct({
                contributionDays: Schema.Array(
                  Schema.Struct({ contributionLevel: ContributionLevelSchema })
                ),
              })
            ),
          }),
        }),
      })
    ),
  }),
});

const levelToNumber = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
} as const;

type GitHubUser = Exclude<
  (typeof GitHubProfileResponseSchema)["Type"]["data"]["user"],
  null
>;

const toProfile = (user: GitHubUser): Profile => {
  const calendar = user.contributionsCollection.contributionCalendar;

  return {
    name: user.name ?? user.login,
    handle: user.login,
    avatarUrl: user.avatarUrl,
    followers: user.followers.totalCount,
    following: user.following.totalCount,
    totalContributions: calendar.totalContributions,
    weeks: calendar.weeks.map((week) =>
      week.contributionDays.map((day) => levelToNumber[day.contributionLevel])
    ),
    organizations: user.organizations.nodes.map((organization) => ({
      name: organization.login,
      avatarUrl: organization.avatarUrl,
    })),
  };
};

const searchError = (message: string) =>
  new GitHubRequestError({
    operation: "searchPullRequests",
    cause: new Error(message),
  });

// A snapshot replaces the last good one, so a short or repeated result must fail.
const requireEveryPullRequest = (
  items: readonly PullRequestSearchItem[],
  total: number
): Effect.Effect<readonly PullRequestSearchItem[], GitHubRequestError> => {
  const distinct = new Set(items.map((item) => item.html_url)).size;

  return items.length === total && distinct === total
    ? Effect.succeed(items)
    : Effect.fail(
        searchError(
          `GitHub reported ${total} pull requests but returned ${items.length} rows with ${distinct} distinct.`
        )
      );
};

/** GitHub HTTP capabilities used by project, contribution, and profile queries. */
export class GitHub extends Context.Service<
  GitHub,
  {
    readonly listRepositories: (
      page: number,
      perPage: number
    ) => Effect.Effect<readonly Repository[], GitHubRequestError>;
    readonly profilePage: Effect.Effect<string, GitHubRequestError>;
    readonly searchPullRequests: Effect.Effect<
      readonly PullRequestSearchItem[],
      GitHubRequestError
    >;
    readonly repository: (
      owner: string,
      name: string
    ) => Effect.Effect<
      {
        readonly full_name: string;
        readonly stargazers_count: number;
        readonly owner_avatar_url: string;
      },
      GitHubRequestError
    >;
    readonly profile: (
      login: string,
      from: string,
      to: string
    ) => Effect.Effect<Profile, GitHubRequestError>;
  }
>()("website/provider/GitHub") {
  /** Constructs the GitHub adapter with an optional API token.
   * @param config - The GitHub username and optional redacted API token.
   * @returns A layer with the HttpClient requirement still available.
   */
  static readonly layerWithoutDependencies = ({
    username,
    token,
    searchRateLimiter: rateLimitBinding,
  }: GitHubLayerConfig) =>
    Layer.effect(
      GitHub,
      Effect.gen(function* layerWithoutDependencies() {
        const baseHttpClient = yield* HttpClient.HttpClient;

        const rateLimitKey = yield* Effect.promise(
          async () => await getSearchRateLimitKey(rateLimitBinding, token)
        );

        const rateLimiter =
          rateLimitKey === undefined || rateLimitBinding === undefined
            ? undefined
            : rateLimitBinding.getByName(`github-search:${rateLimitKey}`);

        const apiClient = baseHttpClient.pipe(
          HttpClient.mapRequest((request) => {
            let withHeaders = HttpClientRequest.setHeader(
              request,
              "User-Agent",
              githubUserAgent
            );

            if (token) {
              withHeaders = HttpClientRequest.setHeader(
                withHeaders,
                "Authorization",
                `Bearer ${Redacted.value(token)}`
              );
            }

            return withHeaders;
          }),
          HttpClient.filterStatusOk
        );

        const publicClient = baseHttpClient.pipe(
          HttpClient.mapRequest((request) =>
            HttpClientRequest.setHeader(request, "User-Agent", githubUserAgent)
          ),
          HttpClient.filterStatusOk
        );

        const readJson = <S extends Schema.Constraint>(
          operation: string,
          schema: S,
          request: HttpClientRequest.HttpClientRequest,
          client = apiClient
        ): Effect.Effect<
          S["Type"],
          GitHubRequestError,
          S["DecodingServices"]
        > =>
          client.execute(request).pipe(
            Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)),
            Effect.mapError(
              (cause) => new GitHubRequestError({ operation, cause })
            )
          );

        const fetchPullRequestSearchPage = (
          query: string,
          page: number
        ): Effect.Effect<
          (typeof SearchResponseSchema)["Type"],
          GitHubRequestError
        > => {
          // Keep authenticated searches well below GitHub's primary limit too:
          // other clients may share the token's quota, and secondary limits
          // can reject bursts before the nominal per-minute limit is reached.
          const rateLimitIntervalMs = 6100;
          const searchUrl = new URL("https://api.github.com/search/issues");
          searchUrl.searchParams.set("q", query);
          searchUrl.searchParams.set("per_page", "100");
          searchUrl.searchParams.set("page", String(page));
          searchUrl.searchParams.set("sort", "updated");

          // GitHub's Search API has a separate, much lower rate limit than
          // the rest of the REST API. Contribution refresh can fan out into
          // many date-partition and pagination requests, so pace each request
          // below GitHub's authenticated and unauthenticated Search API limits.
          const rateLimit = rateLimiter
            ? Effect.tryPromise({
                try: async () =>
                  await rateLimiter.reserveSlot(rateLimitIntervalMs),
                catch: (cause) =>
                  new GitHubRequestError({
                    operation: "searchPullRequests",
                    cause,
                  }),
              }).pipe(
                Effect.flatMap((delayMs) =>
                  delayMs > 0 ? Effect.sleep(`${delayMs} millis`) : Effect.void
                )
              )
            : Effect.sleep(`${rateLimitIntervalMs} millis`);

          return rateLimit.pipe(
            Effect.andThen(
              readJson(
                "searchPullRequests",
                SearchResponseSchema,
                HttpClientRequest.get(searchUrl.toString())
              )
            ),
            // An incomplete page's total cannot be trusted, even to partition.
            Effect.filterOrFail(
              (result) => result.incomplete_results !== true,
              () => searchError("GitHub returned incomplete search results.")
            )
          );
        };

        const collectSearchPages = Effect.fnUntraced(
          function* collectSearchPages(
            query: string,
            firstPage: (typeof SearchResponseSchema)["Type"]
          ): Effect.fn.Return<
            readonly PullRequestSearchItem[],
            GitHubRequestError
          > {
            const items = [...firstPage.items];
            const totalPages = Math.ceil(firstPage.total_count / 100);

            for (let page = 2; page <= totalPages; page += 1) {
              const result = yield* fetchPullRequestSearchPage(query, page);

              if (result.total_count !== firstPage.total_count) {
                return yield* searchError(
                  "GitHub search total changed between pages."
                );
              }

              items.push(...result.items);
            }

            return yield* requireEveryPullRequest(items, firstPage.total_count);
          }
        );

        const listRepositories = Effect.fn("GitHub.listRepositories")(
          function* listRepositories(page: number, perPage: number) {
            if (token) {
              const repositories = yield* runGitHubSdk(
                baseHttpClient,
                Redacted.value(token),
                repos.listForUser({
                  username,
                  page,
                  type: "owner",
                  per_page: perPage,
                })
              ).pipe(
                Effect.catchTag("GitHubRequestError", (error) =>
                  error.cause instanceof Unauthorized
                    ? Effect.logWarning(
                        "GitHub rejected the repository list credential. Using the public API."
                      ).pipe(Effect.as(null))
                    : Effect.fail(error)
                )
              );

              if (repositories !== null) {
                return repositories.map((repository) => ({
                  name: repository.name,
                  full_name: repository.full_name,
                  html_url: repository.html_url,
                  description: repository.description ?? null,
                  language: repository.language,
                  homepage: repository.homepage,
                  archived: repository.archived ?? false,
                  fork: repository.fork,
                  private: repository.private,
                  owner_avatar_url: repository.owner.avatar_url,
                }));
              }
            }

            const repositories = yield* readJson(
              "listRepositories",
              Schema.Array(RepositorySchema),
              HttpClientRequest.get(
                `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=${perPage}&page=${page}&type=owner`
              ),
              publicClient
            );

            return repositories.map(({ owner, ...repository }) => ({
              ...repository,
              owner_avatar_url: owner.avatar_url,
            }));
          }
        );

        const profilePage = publicClient
          .get(`https://github.com/${encodeURIComponent(username)}`)
          .pipe(
            Effect.flatMap((response) => response.text),
            Effect.mapError(
              (cause) =>
                new GitHubRequestError({ operation: "profilePage", cause })
            )
          );

        const searchPullRequests = Effect.fn("GitHub.searchPullRequests")(
          function* searchPullRequests() {
            const fetchDatePartitions = Effect.fnUntraced(
              function* fetchDatePartitions(
                startDate: string,
                endDate: string
              ): Effect.fn.Return<
                readonly PullRequestSearchItem[],
                GitHubRequestError
              > {
                const query = `author:${username} type:pr created:${startDate}..${endDate}`;
                const firstPage = yield* fetchPullRequestSearchPage(query, 1);

                if (firstPage.total_count > 1000) {
                  const start = Date.parse(`${startDate}T00:00:00Z`);
                  const end = Date.parse(`${endDate}T00:00:00Z`);

                  if (start >= end) {
                    return yield* new GitHubRequestError({
                      operation: "searchPullRequests",
                      cause: new Error(
                        `GitHub returned more than 1,000 pull requests for ${startDate}.`
                      ),
                    });
                  }

                  const middle = new Date(Math.floor((start + end) / 2))
                    .toISOString()
                    .slice(0, 10);

                  const nextDate = new Date(
                    Date.parse(`${middle}T00:00:00Z`) + 86_400_000
                  )
                    .toISOString()
                    .slice(0, 10);

                  const partitioned = [
                    ...(yield* fetchDatePartitions(startDate, middle)),
                    ...(yield* fetchDatePartitions(nextDate, endDate)),
                  ];

                  return yield* requireEveryPullRequest(
                    partitioned,
                    firstPage.total_count
                  );
                }

                return yield* collectSearchPages(query, firstPage);
              }
            );

            const query = `author:${username} type:pr`;
            const firstPage = yield* fetchPullRequestSearchPage(query, 1);

            if (firstPage.total_count > 1000) {
              const partitioned = yield* fetchDatePartitions(
                "2008-01-01",
                new Date().toISOString().slice(0, 10)
              );

              return yield* requireEveryPullRequest(
                partitioned,
                firstPage.total_count
              );
            }

            return yield* collectSearchPages(query, firstPage);
          }
        )();

        const repository = Effect.fn("GitHub.repository")(function* repository(
          owner: string,
          name: string
        ) {
          if (token) {
            const response = yield* runGitHubSdk(
              baseHttpClient,
              Redacted.value(token),
              repos.get({ owner, repo: name })
            );

            return {
              full_name: response.full_name,
              stargazers_count: response.stargazers_count,
              owner_avatar_url: response.owner.avatar_url,
            };
          }

          const response = yield* readJson(
            "repository",
            RepositoryDetailSchema,
            HttpClientRequest.get(
              `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
            )
          );

          return {
            full_name: response.full_name,
            stargazers_count: response.stargazers_count,
            owner_avatar_url: response.owner.avatar_url,
          };
        });

        const profile = Effect.fn("GitHub.profile")(function* profile(
          login: string,
          from: string,
          to: string
        ) {
          const response = yield* readJson(
            "profile",
            GitHubProfileResponseSchema,
            HttpClientRequest.post("https://api.github.com/graphql").pipe(
              HttpClientRequest.setHeader("Content-Type", "application/json"),
              HttpClientRequest.bodyJsonUnsafe({
                query: `query FooterProfile($login: String!, $from: DateTime!, $to: DateTime!) {
                    user(login: $login) {
                      login
                      name
                      avatarUrl
                      followers { totalCount }
                      following { totalCount }
                      organizations(first: 10) { nodes { login avatarUrl } }
                      contributionsCollection(from: $from, to: $to) {
                        contributionCalendar {
                          totalContributions
                          weeks { contributionDays { contributionLevel } }
                        }
                      }
                    }
                  }`,
                variables: { login, from, to },
              })
            )
          );

          const { user } = response.data;

          if (!user) {
            return yield* new GitHubRequestError({
              operation: "profile",
              cause: new Error("GitHub profile was not found."),
            });
          }

          return toProfile(user);
        });

        return GitHub.of({
          listRepositories,
          profilePage,
          searchPullRequests,
          repository,
          profile,
        });
      })
    );

  /** Provides the fetch-backed HttpClient for the GitHub adapter.
   * @param config - The GitHub username and optional redacted API token.
   * @returns A fully assembled GitHub provider layer.
   */
  static readonly layer = (config: GitHubLayerConfig) =>
    GitHub.layerWithoutDependencies(config).pipe(
      Layer.provide(FetchHttpClient.layer)
    );
}
