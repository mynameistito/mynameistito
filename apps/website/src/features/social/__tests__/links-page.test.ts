import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { LinksPage } from "@/features/social/components/links-page";
import type { SocialProfileData } from "@/features/social/profiles";
import {
  fallbackGitHubContributionCount,
  fallbackXProfileStats,
  SocialProfilesContext,
} from "@/features/social/use-social-profiles";

const profiles: SocialProfileData = {
  github: {
    name: "Tito",
    handle: "mynameistito",
    avatarUrl: "",
    followers: 42,
    following: 17,
    totalContributions: 12_345,
    weeks: [],
    organizations: [],
  },
  x: {
    name: "Tito",
    handle: "mynameistito",
    description: "",
    location: "",
    followers: 2345,
    following: 0,
    posts: null,
    avatarUrl: null,
    bannerUrl: null,
  },
  tokscale: null,
};

const renderLinks = async (value: SocialProfileData | null) =>
  await renderWithRouter(
    createElement(SocialProfilesContext, { value }, createElement(LinksPage)),
    ["/", "/blog"]
  );

describe("Links page", () => {
  it("shows the GitHub contribution total and X follow counts without extra copy", async () => {
    const html = await renderLinks(profiles);

    expect(html).toContain(">12,345 contributions in the last 12 months<");
    expect(html).toContain(">2,345 followers, 0 following<");
    expect(html).toContain('class="sr-only">X</span>');
  });

  it("shows snapshot counts while profiles load", async () => {
    const html = await renderLinks(null);
    const { followers, following } = fallbackXProfileStats;

    expect(html).toContain(
      `${fallbackGitHubContributionCount.toLocaleString("en-US")} contributions in the last 12 months`
    );
    expect(html).toContain(
      `${followers.toLocaleString("en-US")} followers, ${following.toLocaleString("en-US")} following`
    );
  });

  it("keeps Writing in the current tab and opens external destinations separately", async () => {
    const html = await renderLinks(null);

    expect(html).toContain('href="/blog"');
    expect(html).not.toMatch(/<a[^>]*href="\/blog"[^>]*target=/u);
    expect(html.match(/target="_blank"/gu)).toHaveLength(6);
  });
});
