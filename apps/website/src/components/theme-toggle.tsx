import { constVoid } from "effect/Function";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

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
  const [taps, setTaps] = useState(0);
  useEffect(() => {
    if (taps === 0) {
      return constVoid;
    }

    const timeout = setTimeout(() => {
      setTaps(0);
    }, 3000);

    return () => {
      clearTimeout(timeout);
    };
  }, [taps]);
  const complaint = taps >= 6 ? "You’re wearing out the sun." : "Pick one.";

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
    <span className="relative flex">
      <Hint label={taps >= 4 ? complaint : "Toggle color theme"}>
        <button
          aria-label="Toggle color theme"
          className="icon-button"
          onClick={() => {
            setTaps((count) => count + 1);
            saveTheme(theme === "dark" ? "light" : "dark");
          }}
          type="button"
        >
          {theme === "dark" ? (
            <Moon aria-hidden="true" size={18} />
          ) : (
            <Sun aria-hidden="true" size={18} />
          )}
        </button>
      </Hint>
      {taps >= 4 && (
        <output className="theme-complaint tooltip">{complaint}</output>
      )}
    </span>
  );
};
