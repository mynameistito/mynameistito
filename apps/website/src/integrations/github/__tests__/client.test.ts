import { Effect, Layer, Redacted } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GitHub, GitHubRequestError } from "@/integrations/github/client";

const fixtureToken = Redacted.make("fixture-token");

const githubWithTransport = (
  respond: (request: {
    readonly url: string;
    readonly authorization?: string;
  }) => Response,
  token: Redacted.Redacted | undefined
) => {
  const httpClient = HttpClient.make((request) =>
    Effect.sync(() =>
      HttpClientResponse.fromWeb(
        request,
        respond({
          url: request.url,
          authorization: request.headers.authorization,
        })
      )
    )
  );

  return GitHub.layerWithoutDependencies({
    username: "octocat",
    token,
  }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, httpClient)));
};

const searchPullRequests = async (token?: Redacted.Redacted) => {
  const searchRequests: string[] = [];
  const rateLimitNames: string[] = [];
  const rateLimitIntervals: number[] = [];

  const httpClient = HttpClient.make((request) => {
    searchRequests.push(request.url);

    return Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        Response.json({
          total_count: 0,
          incomplete_results: false,
          items: [],
        })
      )
    );
  });

  const httpClientLayer = Layer.succeed(HttpClient.HttpClient, httpClient);

  const githubLayer = GitHub.layerWithoutDependencies({
    token,
    username: "octocat",
    searchRateLimiter: {
      getByName: (name) => {
        rateLimitNames.push(name);

        return {
          reserveSlot: async (intervalMs) => {
            rateLimitIntervals.push(intervalMs);

            return await Promise.resolve(0);
          },
        };
      },
    },
  }).pipe(Layer.provide(httpClientLayer));

  const results = await Effect.runPromise(
    Effect.provide(
      Effect.gen(function* searchPullRequestsEffect() {
        const github = yield* GitHub;

        return yield* github.searchPullRequests;
      }),
      githubLayer
    )
  );

  return { rateLimitIntervals, rateLimitNames, results, searchRequests };
};

describe("GitHub client", () => {
  it.each([
    {
      scenario: "when GitHub rejects the credential",
      token: fixtureToken,
      expectedHeaders: ["Bearer fixture-token", undefined],
    },
    {
      scenario: "when no credential is configured",
      token: null,
      expectedHeaders: [undefined],
    },
  ])(
    "loads public repositories $scenario",
    async ({ token, expectedHeaders }) => {
      const { owner, ...repository } = {
        name: "example",
        full_name: "octocat/example",
        html_url: "https://github.com/octocat/example",
        description: null,
        archived: false,
        fork: false,
        private: false,
        owner: { avatar_url: "https://example.com/octocat.png" },
      };

      const authorizationHeaders: (string | undefined)[] = [];

      const githubLayer = githubWithTransport(({ authorization }) => {
        authorizationHeaders.push(authorization);

        return authorization === undefined
          ? Response.json([{ ...repository, owner }])
          : Response.json({ message: "Bad credentials" }, { status: 401 });
      }, token ?? undefined);

      const repositories = await Effect.runPromise(
        GitHub.use((github) => github.listRepositories(1, 100)).pipe(
          Effect.provide(githubLayer)
        )
      );

      expect(authorizationHeaders).toStrictEqual(expectedHeaders);
      expect(repositories).toStrictEqual([
        { ...repository, owner_avatar_url: owner.avatar_url },
      ]);
    }
  );

  it("maps authenticated repositories without an anonymous retry", async () => {
    const htmlUrl = "https://github.com/octocat/example";
    const apiUrl = "https://api.github.com/repos/octocat/example";
    const avatarUrl = "https://example.com/octocat.png";

    const githubRepository = {
      ...Object.fromEntries(
        [
          "archive",
          "assignees",
          "blobs",
          "branches",
          "collaborators",
          "comments",
          "commits",
          "compare",
          "contents",
          "contributors",
          "deployments",
          "downloads",
          "events",
          "forks",
          "git_commits",
          "git_refs",
          "git_tags",
          "hooks",
          "issue_comment",
          "issue_events",
          "issues",
          "keys",
          "labels",
          "languages",
          "merges",
          "milestones",
          "notifications",
          "pulls",
          "releases",
          "stargazers",
          "statuses",
          "subscribers",
          "subscription",
          "tags",
          "teams",
          "trees",
        ].map((name) => [`${name}_url`, `${apiUrl}/${name}`])
      ),
      id: 1,
      node_id: "repository",
      name: "example",
      full_name: "octocat/example",
      html_url: htmlUrl,
      url: apiUrl,
      description: null,
      fork: false,
      private: false,
      owner: {
        ...Object.fromEntries(
          [
            "followers",
            "following",
            "gists",
            "starred",
            "subscriptions",
            "organizations",
            "repos",
            "events",
            "received_events",
          ].map((name) => [
            `${name}_url`,
            `https://api.github.com/users/octocat/${name}`,
          ])
        ),
        login: "octocat",
        id: 2,
        node_id: "user",
        avatar_url: avatarUrl,
        gravatar_id: null,
        url: "https://api.github.com/users/octocat",
        html_url: "https://github.com/octocat",
        type: "User",
        site_admin: false,
      },
    };

    const authorizationHeaders: (string | undefined)[] = [];

    const githubLayer = githubWithTransport(({ authorization }) => {
      authorizationHeaders.push(authorization);

      return Response.json([
        githubRepository,
        {
          ...githubRepository,
          name: "archived",
          full_name: "octocat/archived",
          html_url: "https://github.com/octocat/archived",
          description: "An archived project",
          archived: true,
        },
      ]);
    }, fixtureToken);

    const repositories = await Effect.runPromise(
      GitHub.use((github) => github.listRepositories(1, 100)).pipe(
        Effect.provide(githubLayer)
      )
    );

    expect(repositories).toMatchObject([
      {
        name: "example",
        full_name: "octocat/example",
        html_url: htmlUrl,
        description: null,
        archived: false,
        owner_avatar_url: avatarUrl,
      },
      {
        name: "archived",
        full_name: "octocat/archived",
        description: "An archived project",
        archived: true,
      },
    ]);
    expect(authorizationHeaders).toStrictEqual(["Bearer fixture-token"]);
  });

  it("preserves other repository list failures without an anonymous retry", async () => {
    const authorizationHeaders: (string | undefined)[] = [];

    const githubLayer = githubWithTransport(({ authorization }) => {
      authorizationHeaders.push(authorization);

      return Response.json({ message: "Forbidden" }, { status: 403 });
    }, fixtureToken);

    const error = await Effect.runPromise(
      GitHub.use((github) => github.listRepositories(1, 100)).pipe(
        Effect.provide(githubLayer),
        Effect.flip
      )
    );

    expect(error).toBeInstanceOf(GitHubRequestError);
    expect(error.cause).toMatchObject({ _tag: "Forbidden" });
    expect(authorizationHeaders).toStrictEqual(["Bearer fixture-token"]);
  });

  it("sends the credential for repository details and preserves a not-found error", async () => {
    const requests: { url: string; authorization?: string }[] = [];

    const githubLayer = githubWithTransport((request) => {
      requests.push(request);

      return Response.json({ message: "Not Found" }, { status: 404 });
    }, fixtureToken);

    const error = await Effect.runPromise(
      GitHub.use((github) => github.repository("octocat", "example")).pipe(
        Effect.provide(githubLayer),
        Effect.flip
      )
    );

    expect(error).toBeInstanceOf(GitHubRequestError);
    expect(error.cause).toMatchObject({ _tag: "NotFound" });
    expect(requests).toStrictEqual([
      {
        url: "https://api.github.com/repos/octocat/example",
        authorization: "Bearer fixture-token",
      },
    ]);
  });

  it("uses the shared anonymous Search API quota", async () => {
    const { rateLimitIntervals, rateLimitNames, results, searchRequests } =
      await searchPullRequests();

    expect(results).toStrictEqual([]);
    expect(searchRequests).toHaveLength(1);
    expect(searchRequests[0]).toContain("author%3Aoctocat");
    expect(rateLimitNames).toStrictEqual(["github-search:unauthenticated"]);
    expect(rateLimitIntervals).toStrictEqual([6100]);
  }, 10_000);

  it("uses a hashed token identity and the authenticated quota", async () => {
    const token = "test-github-token";

    const { rateLimitIntervals, rateLimitNames, results, searchRequests } =
      await searchPullRequests(Redacted.make(token));

    expect(results).toStrictEqual([]);
    expect(searchRequests).toHaveLength(1);
    expect(rateLimitNames[0]).toMatch(
      /^github-search:authenticated:[a-f0-9]{64}$/u
    );
    expect(rateLimitNames[0]).not.toContain(token);
    expect(rateLimitIntervals).toStrictEqual([6100]);
  });
});

interface SearchPageFixture {
  readonly total_count: number;
  readonly incomplete_results?: boolean;
  readonly items: readonly ReturnType<typeof searchItem>[];
}

const searchItem = (number: number) => ({
  number,
  title: `Pull request ${number}`,
  state: "open",
  html_url: `https://github.com/owner/repo/pull/${number}`,
  repository_url: "https://api.github.com/repos/owner/repo",
});

const searchItems = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => searchItem(first + index));

const searchWith = (
  respond: (query: string, page: number) => SearchPageFixture | undefined
) => {
  const httpClient = HttpClient.make((request, url) =>
    Effect.sync(() =>
      HttpClientResponse.fromWeb(
        request,
        Response.json(
          respond(
            url.searchParams.get("q") ?? "",
            Number(url.searchParams.get("page"))
          )
        )
      )
    )
  );

  const githubLayer = GitHub.layerWithoutDependencies({
    username: "octocat",
    searchRateLimiter: {
      getByName: () => ({
        reserveSlot: async () => await Promise.resolve(0),
      }),
    },
  }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, httpClient)));

  return Effect.gen(function* searchFixturePages() {
    const github = yield* GitHub;

    return yield* github.searchPullRequests;
  }).pipe(Effect.provide(githubLayer));
};

const completePage = (
  total: number,
  items: readonly ReturnType<typeof searchItem>[]
): SearchPageFixture => ({
  total_count: total,
  incomplete_results: false,
  items,
});

const pageOf = (
  items: readonly ReturnType<typeof searchItem>[],
  page: number
): SearchPageFixture =>
  completePage(items.length, items.slice((page - 1) * 100, page * 100));

// A result set too large for one query, which the adapter splits by date.
const partitionedSearch = (
  rootTotal: number,
  older: readonly ReturnType<typeof searchItem>[],
  newer: readonly ReturnType<typeof searchItem>[]
) => {
  const queries = new Set<string>();
  const fullRange = `created:2008-01-01..${new Date().toISOString().slice(0, 10)}`;

  const search = searchWith((query, page) => {
    if (!query.includes("created:") || query.endsWith(fullRange)) {
      return completePage(rootTotal, []);
    }

    queries.add(query);

    return pageOf(query.includes("created:2008-01-01..") ? older : newer, page);
  });

  return { queries, search };
};

describe("GitHub pull request search completeness", () => {
  it("collects every page in order", async () => {
    const items = searchItems(1, 201);

    await expect(
      Effect.runPromise(searchWith((_query, page) => pageOf(items, page)))
    ).resolves.toStrictEqual(items);
  });

  it.each<{
    readonly scenario: string;
    readonly pages: readonly SearchPageFixture[];
    readonly reason: string;
  }>([
    {
      scenario: "a page without the completeness flag",
      pages: [{ total_count: 1, items: searchItems(1, 1) }],
      reason: "incomplete_results",
    },
    {
      scenario: "an incomplete first page",
      pages: [
        { total_count: 1, incomplete_results: true, items: searchItems(1, 1) },
      ],
      reason: "incomplete search results",
    },
    {
      scenario: "an incomplete later page",
      pages: [
        completePage(101, searchItems(1, 100)),
        {
          total_count: 101,
          incomplete_results: true,
          items: searchItems(101, 1),
        },
      ],
      reason: "incomplete search results",
    },
    {
      scenario: "a short page",
      pages: [completePage(2, searchItems(1, 1))],
      reason: "returned 1 rows with 1 distinct",
    },
    {
      scenario: "a duplicate pull request",
      pages: [completePage(2, [searchItem(1), searchItem(1)])],
      reason: "returned 2 rows with 1 distinct",
    },
    {
      scenario: "an extra duplicate row",
      pages: [completePage(1, [searchItem(1), searchItem(1)])],
      reason: "returned 2 rows with 1 distinct",
    },
    {
      scenario: "a total that changes between pages",
      pages: [
        completePage(101, searchItems(1, 100)),
        completePage(102, searchItems(101, 1)),
      ],
      reason: "changed between pages",
    },
  ])("rejects $scenario", async ({ pages, reason }) => {
    const error = await Effect.runPromise(
      searchWith((_query, page) => pages[page - 1]).pipe(Effect.flip)
    );

    expect(error).toBeInstanceOf(GitHubRequestError);
    expect(error.operation).toBe("searchPullRequests");
    expect(String(error.cause)).toContain(reason);
  });

  describe("split by date", () => {
    // The fixture and the adapter must agree on "today", even at UTC midnight.
    // Only Date is faked, so Effect's timers keep running.
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["Date"],
        now: new Date("2027-01-02T23:59:59.999Z"),
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("combines two date ranges into the reported total", async () => {
      const older = searchItems(1, 600);
      const newer = searchItems(601, 600);
      const { queries, search } = partitionedSearch(1200, older, newer);

      await expect(Effect.runPromise(search)).resolves.toStrictEqual([
        ...older,
        ...newer,
      ]);
      expect(queries.size).toBe(2);
    });

    it.each([
      {
        scenario: "a pull request repeated across date ranges",
        rootTotal: 1200,
        newer: searchItems(600, 600),
      },
      {
        scenario: "date ranges that fall short of the reported total",
        rootTotal: 1201,
        newer: searchItems(601, 600),
      },
    ])("rejects $scenario", async ({ rootTotal, newer }) => {
      const { search } = partitionedSearch(
        rootTotal,
        searchItems(1, 600),
        newer
      );

      const error = await Effect.runPromise(search.pipe(Effect.flip));

      expect(error).toBeInstanceOf(GitHubRequestError);
    });
  });

  it("fails when a single day exceeds the search limit", async () => {
    const error = await Effect.runPromise(
      searchWith(() => completePage(1001, [])).pipe(Effect.flip)
    );

    expect(error.cause).toMatchObject({
      message: "GitHub returned more than 1,000 pull requests for 2008-01-01.",
    });
  });
});
