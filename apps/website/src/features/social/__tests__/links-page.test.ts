import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, expect, it } from "vitest";

import type { SocialProfileData } from "@/features/social/profiles";
import { SocialProfilesContext } from "@/features/social/use-social-profiles";
import { Route } from "@/routes/links";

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

describe("Links page", () => {
  it("shows the GitHub contribution total and X follow counts without extra copy", () => {
    const Page = Route.options.component;
    assert.isDefined(Page);

    const html = renderToStaticMarkup(
      createElement(
        SocialProfilesContext,
        { value: profiles },
        createElement(Page)
      )
    );

    expect(html).toContain(">12,345 contributions in the last 12 months<");
    expect(html).toContain(">2,345 followers, 0 following<");
    expect(html).toContain('class="sr-only">X</span>');
  });
});
