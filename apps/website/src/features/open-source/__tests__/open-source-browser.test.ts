import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { OpenSourceBrowser } from "@/features/open-source/components/open-source-browser";
import type {
  ContributionRepository,
  PullRequestState,
} from "@/features/open-source/contributions";

const createRepository = (
  name: string,
  featured: boolean,
  states: readonly PullRequestState[]
): ContributionRepository => ({
  featured,
  name,
  avatarUrl: "https://example.com/avatar.png",
  pullRequests: states.map((state, index) => ({
    state,
    number: index + 1,
    title: `${name} change ${index + 1}`,
    url: `https://github.com/example/${name}/pull/${index + 1}`,
  })),
  repo: `example/${name}`,
  stars: 1,
  url: `https://github.com/example/${name}`,
});

const render = (repositories: readonly ContributionRepository[]) =>
  renderToStaticMarkup(createElement(OpenSourceBrowser, { repositories }));

describe("open source browser", () => {
  it("counts only open and merged pull requests across repositories", () => {
    const html = render([
      createRepository("pinned", true, ["Open", "Closed", "Merged"]),
      createRepository("other", false, ["Merged", "Closed"]),
    ]);

    const text = html.replaceAll(/<[^<>]*>/gu, "");

    expect(text).toContain("All3Open1Merged2");
    expect(text).toContain("3 of 3 pull requests");
    expect(text).not.toContain("Closed");
  });

  it("hides closed pull requests and repositories with no remaining results", () => {
    const html = render([
      createRepository("pinned", true, ["Open", "Closed", "Merged"]),
      createRepository("archived", false, ["Closed"]),
    ]);

    expect(html).toContain("pinned change 1");
    expect(html).toContain("pinned change 3");
    expect(html).not.toContain("pinned change 2");
    expect(html).not.toContain("example/archived");
  });

  it("shortens long featured lists and keeps other repositories closed", () => {
    const html = render([
      createRepository(
        "pinned",
        true,
        Array.from({ length: 7 }, () => "Open")
      ),
      createRepository("other", false, ["Merged"]),
    ]);

    expect(html).toContain("pinned change 5");
    expect(html).not.toContain("pinned change 6");
    expect(html).toMatch(/Show (?:<!-- -->)?2(?:<!-- -->)? more/u);
    expect(html).toContain("1 star, 1 PR");
    expect(html).toMatch(
      /<button[^>]*aria-expanded="false"[^>]*>.*example\/other/su
    );
  });

  it.each([
    ["no repositories", []],
    ["only closed pull requests", [createRepository("old", true, ["Closed"])]],
  ])("does not blame filters when there are %s", (_, repositories) => {
    const html = render(repositories);

    expect(html).toContain("No pull requests to show right now.");
    expect(html).not.toContain("pull requests match");
  });
});
