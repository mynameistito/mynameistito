import { Effect, Fiber, Layer, Logger, ManagedRuntime, Ref } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";

import type { Project } from "@/features/projects/project";
import {
  fetchProjects,
  makeProjectsLayer,
  Projects,
} from "@/features/projects/projects";
import { GitHub, GitHubRequestError } from "@/integrations/github/client";
import type { Repository } from "@/integrations/github/client";

const loadProjects = async (
  runtime: ManagedRuntime.ManagedRuntime<Projects, never>
): Promise<readonly Project[]> =>
  await runtime.runPromise(
    Effect.gen(function* loadProjectsFromService() {
      const service = yield* Projects;

      return yield* service.load();
    })
  );

const record = (name: string): Repository => ({
  name,
  full_name: `mynameistito/${name}`,
  html_url: `https://github.com/mynameistito/${name}`,
  description: "Example project",
  language: "TypeScript",
  homepage: null,
  archived: false,
  fork: false,
  private: false,
  owner_avatar_url: "https://example.com/avatar.png",
});

const profileWithPins = (names: readonly string[]): string =>
  names
    .map(
      (name) =>
        `<li class="pinned-item-list-item"><a href="/mynameistito/${name}">${name}</a></li>`
    )
    .join("");

const requestError = (operation: string) =>
  new GitHubRequestError({
    operation,
    cause: new Error("temporary failure"),
  });

const createGitHubLayer = (
  listRepositories: GitHub["Service"]["listRepositories"],
  profilePage: GitHub["Service"]["profilePage"]
) =>
  Layer.succeed(
    GitHub,
    GitHub.of({
      listRepositories,
      profilePage,
      searchPullRequests: Effect.die("Search is not used by projects."),
      repository: () => Effect.die("Repository is not used by projects."),
      profile: () => Effect.die("Profile is not used by projects."),
    })
  );

const summarize = (projects: readonly Project[]) =>
  projects.map(({ name, featured, source }) => [name, featured, source]);

const unpinned = [
  ["example", false, "https://github.com/mynameistito/example"],
];

const listOwned = () =>
  Effect.succeed([
    record("example"),
    { ...record("secret"), private: true },
    { ...record("forked"), fork: true },
  ]);

const lookupWithoutKnownPins = Effect.gen(function* lookupWithoutKnownPins() {
  const lastPins = yield* Ref.make<readonly string[]>([]);
  const { projects } = yield* fetchProjects(lastPins);

  return projects;
});

const cachedLayer = (githubLayer: Layer.Layer<GitHub>) =>
  makeProjectsLayer({
    fetch: (lastPins) =>
      fetchProjects(lastPins).pipe(Effect.provide(githubLayer)),
  });

describe("project lookup", () => {
  it.each([
    {
      scenario: "no pins",
      profilePage: Effect.succeed("<html></html>"),
      expectedWarnings: 0,
    },
    {
      scenario: "a failed profile lookup",
      profilePage: Effect.fail(requestError("profilePage")),
      expectedWarnings: 1,
    },
  ])(
    "lists owned public repositories with $scenario",
    async ({ profilePage, expectedWarnings }) => {
      const warnings: unknown[] = [];

      const logger = Logger.make(({ logLevel, message }) => {
        if (logLevel === "Warn") {
          warnings.push(message);
        }
      });

      const projects = await Effect.runPromise(
        lookupWithoutKnownPins.pipe(
          Effect.provide(createGitHubLayer(listOwned, profilePage)),
          Effect.provide(Logger.layer([logger]))
        )
      );

      expect(summarize(projects)).toStrictEqual(unpinned);
      expect(warnings).toHaveLength(expectedWarnings);
    }
  );

  it("clears known pins after reading a profile without pins", async () => {
    let calls = 0;

    let profilePage: GitHub["Service"]["profilePage"] = Effect.succeed(
      profileWithPins(["example"])
    );

    const githubLayer = createGitHubLayer(
      () =>
        Effect.suspend(() => {
          calls += 1;

          return listOwned();
        }),
      Effect.suspend(() => profilePage)
    );

    await Effect.runPromise(
      Effect.gen(function* exerciseUnpinning() {
        const service = yield* Projects;

        yield* service.load();
        profilePage = Effect.succeed("<html></html>");

        yield* TestClock.adjust("61 minutes");

        expect(summarize(yield* service.load())).toStrictEqual(unpinned);

        profilePage = Effect.fail(requestError("profilePage"));

        yield* TestClock.adjust("59 minutes");
        yield* service.load();

        expect(calls).toBe(2);

        yield* TestClock.adjust("2 minutes");

        expect(summarize(yield* service.load())).toStrictEqual(unpinned);
        expect(calls).toBe(3);
      }).pipe(
        Effect.provide(cachedLayer(githubLayer)),
        Effect.provide(TestClock.layer())
      )
    );
  });

  it("stops waiting for a hanging profile before the catalog times out", async () => {
    const projects = await Effect.runPromise(
      Effect.gen(function* loadWithHangingProfile() {
        const fiber = yield* Effect.forkChild(lookupWithoutKnownPins);
        yield* TestClock.adjust("2 seconds");

        return yield* Fiber.join(fiber);
      }).pipe(
        Effect.provide(createGitHubLayer(listOwned, Effect.never)),
        Effect.provide(TestClock.layer())
      )
    );

    expect(summarize(projects)).toStrictEqual(unpinned);
  });

  it("features the first three eligible pins in pin order", async () => {
    const names = ["unpinned", "one", "two", "three", "four"];

    const projects = await Effect.runPromise(
      lookupWithoutKnownPins.pipe(
        Effect.provide(
          createGitHubLayer(
            () => Effect.succeed(names.map(record)),
            Effect.succeed(
              profileWithPins(["four", "missing", "two", "one", "three"])
            )
          )
        )
      )
    );

    expect(
      projects.map(({ name, featured }) => [name, featured])
    ).toStrictEqual([
      ["four", true],
      ["two", true],
      ["one", true],
      ["three", false],
      ["unpinned", false],
    ]);
  });

  it("keeps known pins on fresh repositories until the profile recovers", async () => {
    let calls = 0;
    let names = ["one", "two", "three"];

    let profilePage: GitHub["Service"]["profilePage"] = Effect.succeed(
      profileWithPins(["three", "one"])
    );

    const githubLayer = createGitHubLayer(
      () =>
        Effect.sync(() => {
          calls += 1;

          return names.map(record);
        }),
      Effect.suspend(() => profilePage)
    );

    await Effect.runPromise(
      Effect.gen(function* exerciseWarmCache() {
        const service = yield* Projects;

        const load = service
          .load()
          .pipe(
            Effect.map((projects) =>
              projects.map(({ name, featured }) => [name, featured])
            )
          );

        yield* load;
        profilePage = Effect.fail(requestError("profilePage"));
        names = ["new", "three"];

        yield* TestClock.adjust("59 minutes");
        yield* load;

        expect(calls).toBe(1);

        yield* TestClock.adjust("2 minutes");

        expect(yield* load).toStrictEqual([
          ["three", true],
          ["new", false],
        ]);

        profilePage = Effect.succeed(profileWithPins(["new"]));

        yield* TestClock.adjust("4 minutes");
        yield* load;

        expect(calls).toBe(2);

        yield* TestClock.adjust("2 minutes");

        expect(yield* load).toStrictEqual([
          ["new", true],
          ["three", false],
        ]);
      }).pipe(
        Effect.provide(cachedLayer(githubLayer)),
        Effect.provide(TestClock.layer())
      )
    );
  });

  it("retries a failed list lookup and briefly reuses an unpinned result", async () => {
    let calls = 0;

    const githubLayer = createGitHubLayer(
      () =>
        Effect.suspend(() => {
          calls += 1;

          return calls === 1
            ? Effect.fail(requestError("listRepositories"))
            : listOwned();
        }),
      Effect.fail(requestError("profilePage"))
    );

    await Effect.runPromise(
      Effect.gen(function* exerciseProjectCache() {
        const service = yield* Projects;

        expect(yield* service.load()).toStrictEqual([]);
        expect(summarize(yield* service.load())).toStrictEqual(unpinned);

        yield* TestClock.adjust("4 minutes");

        expect(summarize(yield* service.load())).toStrictEqual(unpinned);
        expect(calls).toBe(2);

        yield* TestClock.adjust("2 minutes");
        yield* service.load();

        expect(calls).toBe(3);
      }).pipe(
        Effect.provide(cachedLayer(githubLayer)),
        Effect.provide(TestClock.layer())
      )
    );
  });
});

describe("project cache", () => {
  it("falls back when a project lookup hangs and retries the next request", async () => {
    let calls = 0;

    const projects = [
      {
        name: "example",
        description: "Example project",
        languages: ["TypeScript"],
        image: "https://example.com/avatar.png",
        archived: false,
        featured: true,
        source: "https://github.com/example/example",
      },
    ] as const;

    const runtime = ManagedRuntime.make(
      makeProjectsLayer({
        fetch: () => {
          calls += 1;

          return calls === 1
            ? Effect.never
            : Effect.succeed({ pinsAvailable: true, projects });
        },
        timeout: "1 millis",
      })
    );

    try {
      await expect(loadProjects(runtime)).resolves.toStrictEqual([]);
      await expect(loadProjects(runtime)).resolves.toStrictEqual(projects);
      expect(calls).toBe(2);
    } finally {
      await runtime.dispose();
    }
  });

  it("retries failed lookups and caches the next successful result", async () => {
    let calls = 0;

    const projects = [
      {
        name: "example",
        description: "Example project",
        languages: ["TypeScript"],
        image: "https://example.com/avatar.png",
        archived: false,
        featured: true,
        source: "https://github.com/example/example",
      },
    ] as const;

    const runtime = ManagedRuntime.make(
      makeProjectsLayer({
        fetch: () => {
          calls += 1;

          return calls === 1
            ? Effect.fail(
                new GitHubRequestError({
                  operation: "listRepositories",
                  cause: new Error("temporary failure"),
                })
              )
            : Effect.succeed({ pinsAvailable: true, projects });
        },
      })
    );

    try {
      await expect(loadProjects(runtime)).resolves.toStrictEqual([]);
      await expect(loadProjects(runtime)).resolves.toStrictEqual(projects);
      await expect(loadProjects(runtime)).resolves.toStrictEqual(projects);
      expect(calls).toBe(2);
    } finally {
      await runtime.dispose();
    }
  });
});
