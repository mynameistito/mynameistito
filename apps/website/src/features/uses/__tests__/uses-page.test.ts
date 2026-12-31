import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { UsesPage } from "@/features/uses/components/uses-page";
import { usesSections } from "@/features/uses/inventory";

describe("uses page", () => {
  it("renders the inventory and each section's jump link", async () => {
    const markup = await renderWithRouter(createElement(UsesPage), ["/ai"]);

    for (const { id, title, items } of usesSections) {
      expect(markup).toContain(`href="#${id}"`);
      expect(markup).toContain(`id="${id}"`);
      expect(markup).toContain(title);

      for (const { name } of items) {
        expect(markup).toContain(name);
      }
    }

    for (const href of usesSections.flatMap(({ items }) =>
      items.flatMap((item) => (item.href === undefined ? [] : [item.href]))
    )) {
      expect(markup).toContain(`href="${href}"`);
    }

    expect(markup).toContain('href="/ai"');
  });
});
