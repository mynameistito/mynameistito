import { NotFound } from "@distilled.cloud/github/Errors";
import { Effect, Layer, Redacted, Schema } from "effect";
import { HttpClient, HttpClientError, HttpClientResponse } from "effect/http";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createAppEnv } from "@/env";
import type { ContributionsRefreshBinding, OpenSourceKVBinding } from "@/env";
import {
  loadContributions,
  refreshContributions,
} from "@/features/open-source/contributions";
import { GitHub } from "@/integrations/github/client";
import type { PullRequestSearchItem } from "@/integrations/github/client";
import { GitHubRequestError } from "@/integrations/github/errors";

const snapshotKey = "open-source:contributions:v2";

const StoredContributionsSchema = Schema.Struct({
  refreshedAt: Schema.String,
  repositories: Schema.Array(
    Schema.Struct({
      avatarUrl: Schema.String,
      featured: Schema.Boolean,
      name: Schema.String,
      pullRequests: Schema.Array(
        Schema.Struct({
          number: Schema.Number,
          state: Schema.String,
          title: Schema.String,
          url: Schema.String,
        })
      ),
      repo: Schema.String,
      stars: Schema.Number,
      url: Schema.String,
    })
  ),
});

const decodeStoredContributions = (snapshot: string | undefined) => {
  if (snapshot === undefined) {
    throw new Error("The contributions snapshot was not written.");
  }

  return Schema.decodeUnknownSync(
    Schema.fromJsonString(StoredContributionsSchema)
  )(snapshot);
};

const createKV = (initial?: string) => {
  const values = new Map<string, string>();

  if (initial !== undefined) {
    values.set(snapshotKey, initial);
  }

  const binding: OpenSourceKVBinding = {
    get: async (key) => await Promise.resolve(values.get(key) ?? null),
    put: async (key, value) => {
      await Promise.resolve();
      values.set(key, value);
    },
  };

  return { binding, values };
};

const repository = {
  avatarUrl: "https://avatars.githubusercontent.com/u/1?v=4",
  featured: false,
  name: "repo",
  pullRequests: [
    {
      number: 42,
      state: "Merged",
      title: "Add a useful feature",
      url: "https://github.com/owner/repo/pull/42",
    },
  ],
  repo: "owner/repo",
  stars: 1200,
  url: "https://github.com/owner/repo",
} as const;

const pullRequest = {
  html_url: "https://github.com/owner/repo/pull/42",
  number: 42,
  pull_request: { merged_at: "2026-10-09T12:00:00Z" },
  repository_url: "https://api.github.com/repos/owner/repo",
  state: "closed",
  title: "Add a useful feature",
} satisfies PullRequestSearchItem;

const createGitHubLayer = (
  searchPullRequests: readonly PullRequestSearchItem[],
  repositoryLookup: GitHub["Service"]["repository"],
  search: GitHub["Service"]["searchPullRequests"] = Effect.succeed(
    searchPullRequests
  )
) =>
  Layer.succeed(
    GitHub,
    GitHub.of({
      listRepositories: () => Effect.succeed([]),
      profilePage: Effect.succeed(""),
      searchPullRequests: search,
      repository: repositoryLookup,
      profile: () =>
        Effect.fail(
          new GitHubRequestError({
            operation: "profile",
            cause: new Error(
              "Profile is not used by contribution refresh tests."
            ),
          })
        ),
    })
  );

type RepositoryTransport = (
  request: Parameters<typeof HttpClientResponse.fromWeb>[0]
) => Effect.Effect<
  HttpClientResponse.HttpClientResponse,
  HttpClientError.HttpClientError
>;

const respondWith =
  (status: number): RepositoryTransport =>
  (request) =>
    Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        Response.json({ message: "Fixture failure" }, { status })
      )
    );

const failTransport: RepositoryTransport = (request) =>
  Effect.fail(
    new HttpClientError.HttpClientError({
      reason: new HttpClientError.TransportError({ request }),
    })
  );

// Looks repositories up through the real adapter over a fixture transport.
const lookupThroughAdapter =
  (
    transport: RepositoryTransport,
    token: Redacted.Redacted | undefined
  ): GitHub["Service"]["repository"] =>
  (owner, name) =>
    GitHub.use((github) => github.repository(owner, name)).pipe(
      Effect.provide(
        GitHub.layerWithoutDependencies({ username: "octocat", token }).pipe(
          Layer.provide(
            Layer.succeed(HttpClient.HttpClient, HttpClient.make(transport))
          )
        )
      )
    );

const credentials = [
  { adapter: "authenticated SDK", token: Redacted.make("fixture-token") },
  { adapter: "anonymous HTTP", token: null },
];

interface SearchPageFixture {
  readonly total_count: number;
  readonly incomplete_results: boolean;
  readonly items: readonly PullRequestSearchItem[];
}

const searchThroughAdapter = (
  respond: (page: number) => SearchPageFixture,
  intervals: number[]
) => {
  const httpClient = HttpClient.make((request, url) =>
    Effect.sync(() =>
      HttpClientResponse.fromWeb(
        request,
        Response.json(
          url.pathname === "/search/issues"
            ? respond(Number(url.searchParams.get("page")))
            : {
                full_name: repository.repo,
                stargazers_count: repository.stars,
                owner: { avatar_url: repository.avatarUrl },
              }
        )
      )
    )
  );

  return GitHub.layerWithoutDependencies({
    username: "octocat",
    searchRateLimiter: {
      getByName: () => ({
        reserveSlot: async (intervalMs) => {
          intervals.push(intervalMs);

          return await Promise.resolve(0);
        },
      }),
    },
  }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, httpClient)));
};

describe("open-source contribution snapshots", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("serves the last valid KV snapshot without contacting GitHub", async () => {
    const { binding } = createKV(
      JSON.stringify({
        refreshedAt: "2099-10-10T00:00:00Z",
        repositories: [
          repository,
          {
            ...repository,
            name: "personal-project",
            repo: "mynameistito/personal-project",
          },
        ],
      })
    );

    const create = vi
      .fn<ContributionsRefreshBinding["create"]>()
      .mockResolvedValue({ id: "should-not-run" });

    const env = createAppEnv({
      OPEN_SOURCE_KV: binding,
      CONTRIBUTIONS_REFRESH: { create },
    });

    await expect(
      Effect.runPromise(loadContributions(env))
    ).resolves.toStrictEqual([repository]);
    expect(create).not.toHaveBeenCalled();
  });

  it("returns promptly and starts one deterministic refresh Workflow on a cache miss", async () => {
    const { binding } = createKV();

    const create = vi
      .fn<ContributionsRefreshBinding["create"]>()
      .mockImplementation(async ({ id }) => await Promise.resolve({ id }));

    const env = createAppEnv({
      OPEN_SOURCE_KV: binding,
      CONTRIBUTIONS_REFRESH: { create },
    });

    await expect(
      Effect.runPromise(loadContributions(env))
    ).resolves.toStrictEqual([]);
    expect(create.mock.calls[0]?.[0].id).toMatch(
      /^contributions-refresh-\d+$/u
    );
  });

  it("serves stale snapshots and starts a refresh Workflow", async () => {
    const { binding } = createKV(
      JSON.stringify({
        refreshedAt: "2000-01-01T00:00:00Z",
        repositories: [repository],
      })
    );

    const create = vi
      .fn<ContributionsRefreshBinding["create"]>()
      .mockImplementation(async ({ id }) => await Promise.resolve({ id }));

    const env = createAppEnv({
      OPEN_SOURCE_KV: binding,
      CONTRIBUTIONS_REFRESH: { create },
    });

    await expect(
      Effect.runPromise(loadContributions(env))
    ).resolves.toStrictEqual([repository]);
    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0]?.[0].params).toStrictEqual({});
    expect(create.mock.calls[0]?.[0].id).toMatch(
      /^contributions-refresh-\d+$/u
    );
  });

  it("ignores a malformed snapshot instead of failing the page loader", async () => {
    const { binding } = createKV("not-json");

    const create = vi
      .fn<ContributionsRefreshBinding["create"]>()
      .mockImplementation(async ({ id }) => await Promise.resolve({ id }));

    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      Effect.runPromise(
        loadContributions(
          createAppEnv({
            OPEN_SOURCE_KV: binding,
            CONTRIBUTIONS_REFRESH: { create },
          })
        )
      )
    ).resolves.toStrictEqual([]);
    expect(create).toHaveBeenCalledOnce();
  });

  it("publishes a complete snapshot after successful GitHub fetches", async () => {
    const { binding, values } = createKV();

    const githubLayer = createGitHubLayer([pullRequest], () =>
      Effect.succeed({
        full_name: repository.repo,
        stargazers_count: repository.stars,
        owner_avatar_url: repository.avatarUrl,
      })
    );

    const result = await Effect.runPromise(
      refreshContributions(
        createAppEnv({ OPEN_SOURCE_KV: binding }),
        githubLayer
      )
    );

    expect(result.repositoryCount).toBe(1);
    expect(result).toMatchObject({
      pullRequestCount: 1,
      pullRequestsByState: { open: 0, merged: 1, closed: 0 },
      repositories: [
        {
          name: repository.name,
          repo: repository.repo,
          stars: repository.stars,
          pullRequestCount: 1,
        },
      ],
    });

    const stored = decodeStoredContributions(values.get(snapshotKey));

    expect(stored).toMatchObject({ repositories: [repository] });
    expect(stored.refreshedAt).toStrictEqual(expect.any(String));
  });

  it("features OpenTechCheck instead of opencode", async () => {
    const { binding, values } = createKV();
    const repositories = ["PGHQdev/OpenTechCheck", "anomalyco/opencode"];

    const searchResults = repositories.map((repo) => ({
      ...pullRequest,
      repository_url: `https://api.github.com/repos/${repo}`,
    }));

    const githubLayer = createGitHubLayer(searchResults, (owner, name) =>
      Effect.succeed({
        full_name: `${owner}/${name}`,
        stargazers_count: 1,
        owner_avatar_url: repository.avatarUrl,
      })
    );

    await Effect.runPromise(
      refreshContributions(
        createAppEnv({ OPEN_SOURCE_KV: binding }),
        githubLayer
      )
    );

    const stored = decodeStoredContributions(values.get(snapshotKey));

    expect(
      stored.repositories.map(
        ({
          repo: name,
          featured,
        }: {
          readonly repo: string;
          readonly featured: boolean;
        }) => [name, featured]
      )
    ).toStrictEqual([
      ["PGHQdev/OpenTechCheck", true],
      ["anomalyco/opencode", false],
    ]);
  });

  it("omits explicitly ignored repositories, ignored organizations, and own repos", async () => {
    const { binding, values } = createKV();

    const repositoryNames = [
      "kus/csgo-modded-server-assets",
      "R44VC0RP/opencode-cloudflare",
      "R44VC0RP/opencode-browserbase",
      "coppinger/screenshotgun-app",
      "vercel-labs/agent-browser",
      "vercel-labs/skills",
      "signalapp/Signal-Android",
      "Vendicated/Vencord",
      "is-a-dev/register",
      "NoeFabris/opencode-antigravity-auth",
      "mulaRahul/keyviz",
      "open-domains/register",
      "hainguyents13/mechvibes",
      "afar1/fieldtheory-cli",
      "lunel-dev/lunel",
      "wesbos/JSON-Alexander",
      "ValveSoftware/counter-strike_rules_and_regs",
      "shekohex/opencode-pty",
      "kitlangton/2password",
      "kulterryan/who-to-bother-at-on-x",
      "thomasgauvin/mcp-interceptor",
      "TheSkeld/game-server",
      "KillzoneGaming/game-server",
      "mynameistito/personal-project",
      "keep/visible-repo",
    ];

    const searchResults = repositoryNames.map((repo) => ({
      ...pullRequest,
      html_url: `https://github.com/${repo}/pull/42`,
      repository_url: `https://api.github.com/repos/${repo}`,
    }));

    const repositoryLookups: string[] = [];

    const githubLayer = createGitHubLayer(searchResults, (owner, name) => {
      repositoryLookups.push(`${owner}/${name}`);

      return Effect.succeed({
        full_name: `${owner}/${name}`,
        stargazers_count: 1,
        owner_avatar_url: repository.avatarUrl,
      });
    });

    await Effect.runPromise(
      refreshContributions(
        createAppEnv({ OPEN_SOURCE_KV: binding }),
        githubLayer
      )
    );

    const stored = decodeStoredContributions(values.get(snapshotKey));

    expect(
      stored.repositories.map(({ repo }: { readonly repo: string }) => repo)
    ).toStrictEqual(["keep/visible-repo"]);
    expect(repositoryLookups).toStrictEqual(["keep/visible-repo"]);
  });

  it("includes contributions from repositories with fewer than 1,000 stars", async () => {
    const { binding, values } = createKV();

    const smallRepository = {
      ...repository,
      name: "small-repo",
      pullRequests: [
        {
          ...repository.pullRequests[0],
          url: "https://github.com/owner/small-repo/pull/42",
        },
      ],
      repo: "owner/small-repo",
      stars: 12,
      url: "https://github.com/owner/small-repo",
    };

    const githubLayer = createGitHubLayer([pullRequest], () =>
      Effect.succeed({
        full_name: smallRepository.repo,
        stargazers_count: smallRepository.stars,
        owner_avatar_url: smallRepository.avatarUrl,
      })
    );

    await Effect.runPromise(
      refreshContributions(
        createAppEnv({ OPEN_SOURCE_KV: binding }),
        githubLayer
      )
    );

    const stored = decodeStoredContributions(values.get(snapshotKey));

    expect(stored.repositories).toHaveLength(1);
    expect(stored.repositories[0]).toMatchObject({
      repo: "owner/small-repo",
      stars: 12,
    });
  });

  it("keeps the old snapshot when publishing the refreshed data fails", async () => {
    const { binding, values } = createKV("previous snapshot");

    const failingBinding: OpenSourceKVBinding = {
      ...binding,
      put: async () => {
        await Promise.resolve();
        throw new Error("KV unavailable");
      },
    };

    const githubLayer = createGitHubLayer([], () =>
      Effect.succeed({
        full_name: repository.repo,
        stargazers_count: repository.stars,
        owner_avatar_url: repository.avatarUrl,
      })
    );

    await expect(
      Effect.runPromise(
        refreshContributions(
          createAppEnv({ OPEN_SOURCE_KV: failingBinding }),
          githubLayer
        )
      )
    ).rejects.toThrow("KV unavailable");
    expect(values.get(snapshotKey)).toBe("previous snapshot");
  });

  it("keeps the old snapshot when a repository lookup fails", async () => {
    const { binding, values } = createKV("previous snapshot");

    const githubError = new GitHubRequestError({
      operation: "repository",
      cause: new Error("GitHub unavailable"),
    });

    const githubLayer = createGitHubLayer([pullRequest], () =>
      Effect.fail(githubError)
    );

    await expect(
      Effect.runPromise(
        refreshContributions(
          createAppEnv({ OPEN_SOURCE_KV: binding }),
          githubLayer
        )
      )
    ).rejects.toMatchObject({ _tag: "GitHubRequestError" });
    expect(values.get(snapshotKey)).toBe("previous snapshot");
  });

  it.each(credentials)(
    "skips a repository missing from the $adapter and publishes the rest once",
    async ({ token }) => {
      const { binding, values } = createKV();
      const writes: string[] = [];

      const countingBinding: OpenSourceKVBinding = {
        ...binding,
        put: async (key, value) => {
          writes.push(value);
          await binding.put(key, value);
        },
      };

      const missing = lookupThroughAdapter(
        respondWith(404),
        token ?? undefined
      );

      const githubLayer = createGitHubLayer(
        [
          {
            ...pullRequest,
            repository_url: "https://api.github.com/repos/owner/vanished",
          },
          pullRequest,
        ],
        (owner, name) =>
          name === "vanished"
            ? missing(owner, name)
            : Effect.succeed({
                full_name: repository.repo,
                stargazers_count: repository.stars,
                owner_avatar_url: repository.avatarUrl,
              })
      );

      await Effect.runPromise(
        refreshContributions(
          createAppEnv({ OPEN_SOURCE_KV: countingBinding }),
          githubLayer
        )
      );

      expect(writes).toHaveLength(1);
      expect(
        decodeStoredContributions(values.get(snapshotKey)).repositories
      ).toStrictEqual([repository]);
    }
  );

  it.each(
    credentials.flatMap((credential) =>
      [
        { failure: "a 403", transport: respondWith(403) },
        { failure: "a 500", transport: respondWith(500) },
        { failure: "a transport error", transport: failTransport },
      ].map((scenario) => ({ ...credential, ...scenario }))
    )
  )(
    "keeps the old snapshot after $failure from the $adapter",
    async ({ token, transport }) => {
      const { binding, values } = createKV("previous snapshot");

      const githubLayer = createGitHubLayer(
        [pullRequest],
        lookupThroughAdapter(transport, token ?? undefined)
      );

      await expect(
        Effect.runPromise(
          refreshContributions(
            createAppEnv({ OPEN_SOURCE_KV: binding }),
            githubLayer
          )
        )
      ).rejects.toMatchObject({ _tag: "GitHubRequestError" });
      expect(values.get(snapshotKey)).toBe("previous snapshot");
    }
  );

  it("does not skip a not-found failure from the search stage", async () => {
    const { binding, values } = createKV("previous snapshot");

    const githubLayer = createGitHubLayer(
      [],
      () => Effect.die("Repository lookup was called."),
      Effect.fail(
        new GitHubRequestError({
          operation: "searchPullRequests",
          cause: new NotFound({ message: "Not Found" }),
        })
      )
    );

    await expect(
      Effect.runPromise(
        refreshContributions(
          createAppEnv({ OPEN_SOURCE_KV: binding }),
          githubLayer
        )
      )
    ).rejects.toMatchObject({ _tag: "GitHubRequestError" });
    expect(values.get(snapshotKey)).toBe("previous snapshot");
  });

  it("keeps the old snapshot when the search is incomplete", async () => {
    const { binding, values } = createKV("previous snapshot");
    const put = vi.fn<OpenSourceKVBinding["put"]>();

    await expect(
      Effect.runPromise(
        refreshContributions(
          createAppEnv({ OPEN_SOURCE_KV: { ...binding, put } }),
          searchThroughAdapter(
            () => ({
              total_count: 1,
              incomplete_results: true,
              items: [pullRequest],
            }),
            []
          )
        )
      )
    ).rejects.toMatchObject({ _tag: "GitHubRequestError" });
    expect(put).not.toHaveBeenCalled();
    expect(values.get(snapshotKey)).toBe("previous snapshot");
  });

  it("publishes a complete multi-page search once, in order and paced", async () => {
    const { binding, values } = createKV();
    const numbers = Array.from({ length: 101 }, (_, index) => index + 1);
    const intervals: number[] = [];

    const items = numbers.map((number) => ({
      ...pullRequest,
      number,
      html_url: `https://github.com/owner/repo/pull/${number}`,
    }));

    const put = vi.fn<OpenSourceKVBinding["put"]>(binding.put);

    await Effect.runPromise(
      refreshContributions(
        createAppEnv({ OPEN_SOURCE_KV: { ...binding, put } }),
        searchThroughAdapter(
          (page) => ({
            total_count: items.length,
            incomplete_results: false,
            items: items.slice((page - 1) * 100, page * 100),
          }),
          intervals
        )
      )
    );

    const [stored] = decodeStoredContributions(
      values.get(snapshotKey)
    ).repositories;

    expect(put).toHaveBeenCalledOnce();
    expect(stored?.pullRequests.map(({ number }) => number)).toStrictEqual(
      numbers
    );
    expect(intervals).toStrictEqual([6100, 6100]);
  });
});
