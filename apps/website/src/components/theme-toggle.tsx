import { Button } from "@ui-sdk/react/button";
import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { Hint } from "@/components/hint";

type Theme = "dark" | "light";

const themeEvent = "site-theme-change";

// Choices that could not be saved. Keyed by document so nothing is shared across
// server requests.
const unsavedThemes = new WeakMap<Document, Theme>();

const subscribeToTheme = (onChange: () => void) => {
  const onStorage = (event: StorageEvent) => {
    // A theme saved in another tab, or cleared storage, replaces an unsaved one.
    if (event.key === "theme" || event.key === null) {
      unsavedThemes.delete(document);
    }

    onChange();
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener(themeEvent, onChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(themeEvent, onChange);
  };
};

const getTheme = (): Theme => {
  const unsaved = unsavedThemes.get(document);

  if (unsaved) {
    return unsaved;
  }

  try {
    return window.localStorage.getItem("theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

const getServerTheme = (): Theme => "dark";

const saveTheme = (theme: Theme) => {
  try {
    window.localStorage.setItem("theme", theme);
    unsavedThemes.delete(document);
  } catch {
    unsavedThemes.set(document, theme);
  }

  window.dispatchEvent(new Event(themeEvent));
};

/** Switches between the dark and light themes, remembering the choice.
 * @returns The theme button.
 */
export const ThemeToggle = () => {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getTheme,
    getServerTheme
  );

  useEffect(() => {
    // The hydration snapshot is dark; preserve the stored theme until it updates.
    if (theme === getTheme()) {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  return (
    <Hint label="Toggle color theme">
      <Button
        aria-label="Toggle color theme"
        className="icon-button"
        onClick={() => {
          saveTheme(theme === "dark" ? "light" : "dark");
        }}
        type="button"
      >
        {theme === "dark" ? (
          <Moon aria-hidden="true" size={18} />
        ) : (
          <Sun aria-hidden="true" size={18} />
        )}
      </Button>
    </Hint>
  );
};
