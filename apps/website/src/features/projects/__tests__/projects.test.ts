import { Effect, Fiber, Layer, ManagedRuntime } from "effect";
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

describe("project lookup", () => {
  it.each([
    { scenario: "no pins", profilePage: Effect.succeed("<html></html>") },
    {
      scenario: "a failed profile lookup",
      profilePage: Effect.fail(requestError("profilePage")),
    },
  ])(
    "lists owned public repositories with $scenario",
    async ({ profilePage }) => {
      const projects = await Effect.runPromise(
        fetchProjects.pipe(
          Effect.provide(createGitHubLayer(listOwned, profilePage))
        )
      );

      expect(summarize(projects)).toStrictEqual(unpinned);
    }
  );

  it("stops waiting for a hanging profile before the catalog times out", async () => {
    const projects = await Effect.runPromise(
      Effect.gen(function* loadWithHangingProfile() {
        const fiber = yield* Effect.forkChild(fetchProjects);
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
      fetchProjects.pipe(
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

  it("retries a failed list lookup and reuses an unpinned result for one hour", async () => {
    let calls = 0;

    const githubLayer = createGitHubLayer(
      () =>
        Effect.suspend(() => {
          calls += 1;

          return calls === 1
            ? Effect.fail(requestError("listRepositories"))
            : listOwned();
        }),
      Effect.succeed("<html></html>")
    );

    const projectsLayer = makeProjectsLayer({
      fetch: () => fetchProjects.pipe(Effect.provide(githubLayer)),
    });

    await Effect.runPromise(
      Effect.gen(function* exerciseProjectCache() {
        const service = yield* Projects;

        expect(yield* service.load()).toStrictEqual([]);
        expect(summarize(yield* service.load())).toStrictEqual(unpinned);

        yield* TestClock.adjust("59 minutes");

        expect(summarize(yield* service.load())).toStrictEqual(unpinned);
        expect(calls).toBe(2);

        yield* TestClock.adjust("2 minutes");
        yield* service.load();

        expect(calls).toBe(3);
      }).pipe(Effect.provide(projectsLayer), Effect.provide(TestClock.layer()))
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

          return calls === 1 ? Effect.never : Effect.succeed(projects);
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
            : Effect.succeed(projects);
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
