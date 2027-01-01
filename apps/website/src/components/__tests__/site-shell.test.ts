import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { navigationItems } from "@/components/site-navigation";

const paths = ["/", ...navigationItems.map(({ to }) => to)];

describe("site shell", () => {
  it("lists Links and Privacy in the main navigation only", async () => {
    const header = await renderWithRouter(createElement(SiteHeader), paths);
    const footer = await renderWithRouter(createElement(SiteFooter), paths);

    expect(header).toMatch(/href="\/links"[^>]*>Links<\/a>/u);
    expect(header).toMatch(/href="\/privacy"[^>]*>Privacy<\/a>/u);
    expect(footer).not.toContain('href="/links"');
    expect(footer).not.toContain('href="/privacy"');
  });

  it("links to every page and names the icon-only controls", async () => {
    const html = await renderWithRouter(createElement(SiteHeader), paths);

    for (const { label, to } of navigationItems) {
      expect(html).toMatch(
        new RegExp(`<a[^>]*href="${to}"[^>]*>${label}</a>`, "u")
      );
    }

    for (const label of [
      "Search the site",
      "Toggle color theme",
      "View visitor activity",
      "Open menu",
    ]) {
      expect(html).toContain(`aria-label="${label}"`);
    }
  });

  it("names the icon-only social links", async () => {
    const html = await renderWithRouter(createElement(SiteFooter), paths);

    for (const label of ["GitHub", "X", "Tokscale"]) {
      expect(html).toContain(`aria-label="${label}"`);
    }
  });

  it("opens external profiles in a new tab and the AI page in place", async () => {
    const html = await renderWithRouter(createElement(SiteFooter), paths);

    const linkTo = (href: string) =>
      new RegExp(`<a[^>]*href="${href}"[^>]*>`, "u").exec(html)?.[0];

    expect(linkTo("https://github.com/mynameistito")).toContain(
      'target="_blank"'
    );
    expect(linkTo("https://x.com/mynameistito")).toContain('target="_blank"');
    expect(linkTo("/ai")).not.toContain("target=");
  });
});
