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
  it("counts pull requests by state across every repository", () => {
    const html = render([
      createRepository("pinned", true, ["Open", "Merged", "Merged"]),
      createRepository("other", false, ["Closed"]),
    ]);

    const text = html.replaceAll(/<[^<>]*>/gu, "");

    expect(text).toMatch(/All4Open1Merged2Closed1/u);
    expect(text).toContain("4 of 4 pull requests");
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

  it("explains an empty list", () => {
    expect(render([])).toContain("No pull requests match the selected state.");
  });
});
