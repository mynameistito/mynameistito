import { Button } from "@ui-sdk/react/button";
import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { Hint } from "@/components/hint";

type Theme = "dark" | "light";

const themeEvent = "site-theme-change";

const subscribeToTheme = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(themeEvent, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(themeEvent, onChange);
  };
};

const getTheme = (): Theme => {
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
  } catch {
    return;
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
