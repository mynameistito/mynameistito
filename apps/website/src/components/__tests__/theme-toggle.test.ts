// @vitest-environment happy-dom

import { createElement } from "react";
import type { FunctionComponent } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const roots: Root[] = [];

// A fresh module per test keeps unsaved choices from leaking between tests.
const loadToggle = async () => {
  vi.resetModules();
  const { ThemeToggle } = await import("@/components/theme-toggle");

  return ThemeToggle;
};

const addToggle = (ThemeToggle: FunctionComponent) => {
  // Workers types overload `append`, so the container is added as markup.
  document.body.insertAdjacentHTML("beforeend", "<div></div>");
  const container = document.body.lastElementChild;

  if (!container) {
    throw new TypeError("Missing toggle container");
  }

  const root = createRoot(container);
  roots.push(root);
  flushSync(() => {
    root.render(createElement(ThemeToggle));
  });
  const button = container.querySelector("button");

  if (!button) {
    throw new TypeError("Missing theme button");
  }

  return button;
};

const mountToggle = async () => addToggle(await loadToggle());

/** Replaces browser storage with one that refuses writes.
 * @param stored - The theme saved before writes stopped working.
 * @returns The storage, whose reads tests can control.
 */
const stubReadOnlyStorage = (stored: string) => {
  const storage = {
    getItem: vi.fn<(key: string) => string | null>(() => stored),
    setItem: vi.fn<(key: string, value: string) => void>(() => {
      throw new DOMException("Denied", "SecurityError");
    }),
  };

  vi.stubGlobal("localStorage", storage);

  return storage;
};

/** Reads the theme the document and every mounted toggle currently show.
 * @returns The document theme followed by each button's icon.
 */
const shownThemes = () => [
  document.documentElement.dataset.theme,
  ...[...document.querySelectorAll("button svg")].map((icon) =>
    icon.classList.contains("lucide-sun") ? "light" : "dark"
  ),
];

const changeInAnotherTab = (key: string) => {
  window.dispatchEvent(new StorageEvent("storage", { key }));
};

describe("theme toggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    for (const root of roots.splice(0)) {
      root.unmount();
    }

    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.body.replaceChildren();
  });

  it("keeps switching every toggle when the choice cannot be saved", async () => {
    stubReadOnlyStorage("dark");
    const ThemeToggle = await loadToggle();
    const button = addToggle(ThemeToggle);
    addToggle(ThemeToggle);

    button.click();
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["light", "light", "light"]);
    });

    button.click();
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["dark", "dark", "dark"]);
    });
  });

  it("keeps switching when storage cannot be read or written", async () => {
    const storage = stubReadOnlyStorage("dark");
    storage.getItem.mockImplementation(() => {
      throw new DOMException("Denied", "SecurityError");
    });
    const button = await mountToggle();

    button.click();
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["light", "light"]);
    });

    button.click();
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["dark", "dark"]);
    });
  });

  it("saves the choice when storage is available", async () => {
    const button = await mountToggle();

    button.click();
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["light", "light"]);
    });

    expect(window.localStorage.getItem("theme")).toBe("light");
  });

  it("follows a theme changed in another tab", async () => {
    await mountToggle();
    window.localStorage.setItem("theme", "light");

    changeInAnotherTab("theme");

    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["light", "light"]);
    });
  });

  it("drops an unsaved choice only for a theme change in another tab", async () => {
    stubReadOnlyStorage("dark");
    const button = await mountToggle();
    button.click();

    changeInAnotherTab("unrelated");
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["light", "light"]);
    });

    changeInAnotherTab("theme");
    await vi.waitFor(() => {
      expect(shownThemes()).toStrictEqual(["dark", "dark"]);
    });
  });

  it("stops listening for changes once unmounted", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    await mountToggle();

    // Typed as strings because Workers types narrow the window's event names.
    const themeEvents = new Set<string>(["storage", "site-theme-change"]);
    const registered = add.mock.calls.filter(([type]) => themeEvents.has(type));

    roots.pop()?.unmount();

    // Proves both were registered, so the removal check below cannot be empty.
    expect(registered.map(([type]) => type).toSorted()).toStrictEqual([
      "site-theme-change",
      "storage",
    ]);
    // Functions compare by identity, so each registered callback must be removed.
    expect(remove.mock.calls).toStrictEqual(expect.arrayContaining(registered));
  });
});
