import { Link } from "@tanstack/react-router";
import { constVoid } from "effect/Function";
import { useEffect, useSyncExternalStore } from "react";

import { Constellation } from "@/features/home/components/constellation";
import { SkyAvatar } from "@/features/home/components/sky-avatar";
import { Lightning, SkyScenery } from "@/features/home/components/sky-scenery";
import { nzSkyAt } from "@/features/home/nz-sky";
import type { NzSky } from "@/features/home/nz-sky";
import type { Weather } from "@/features/home/weather";
import type { SkyWeather } from "@/features/home/weather-conditions";
import { usePlayground } from "@/features/secrets/components/playground";
import { resolveSky } from "@/features/secrets/playground";

const minuteMs = 60_000;
const currentMinute = () => Math.floor(Date.now() / minuteMs);

const subscribeToMinutes = (onChange: () => void) => {
  // Checked often enough that the clock never trails by more than a second.
  const timer = setInterval(onChange, 1000);

  return () => {
    clearInterval(timer);
  };
};

/** A reading older than this no longer describes the sky outside. */
const maxWeatherAgeMs = 3 * 60 * minuteMs;

const descriptions: Record<SkyWeather["condition"], string> = {
  clear: "clear",
  fog: "foggy",
  overcast: "overcast",
  "partly-cloudy": "partly cloudy",
  rain: "raining",
  snow: "snowing",
  storm: "stormy",
};

/** Turns wind speed into how long a cloud takes to cross the sky.
 * @param windSpeed - The wind speed in kilometres per hour.
 * @returns The crossing time as a CSS duration.
 */
const driftDuration = (windSpeed: number) =>
  Math.round(Math.max(20, 1600 / (windSpeed + 12)));

/** Turns wind speed into how far rain and snow lean.
 * @param windSpeed - The wind speed in kilometres per hour.
 * @returns The lean as a CSS angle.
 */
const windSlant = (windSpeed: number) =>
  `${Math.round(Math.min(windSpeed / 2, 30))}deg`;

const clocks = {
  night: "12:00 am",
  day: "2:00 pm",
  dawn: "6:00 am",
  dusk: "8:45 pm",
};

/** Draws the home page opening for a given sky.
 * @param sky - The time of day to draw.
 * @param weather - The weather to draw, or `null` when it is unknown.
 * @returns The introduction, local time and weather.
 */
export const SkyScene = ({
  sky,
  weather,
}: {
  readonly sky: NzSky;
  readonly weather: SkyWeather | null;
}) => {
  const { state, dispatch } = usePlayground();

  const { condition, phase, aurora, nextPhase, nextWeather, simulated } =
    resolveSky(state, sky, weather);

  const speed = state.fast ? 5 : 1;
  useEffect(() => {
    if (!state.eclipse) {
      return constVoid;
    }

    const timer = setTimeout(() => {
      dispatch("eclipse");
    }, 15_000);

    return () => {
      clearTimeout(timer);
    };
  }, [dispatch, state.eclipse]);
  const windSpeed = weather?.windSpeed ?? 15;

  return (
    <section
      aria-label="Introduction"
      className="sky rounded-3xl md:min-h-115"
      data-phase={phase}
      data-weather={condition}
      data-flipped={state.flipped}
      data-escaped={state.escaped}
      data-floating={state.floating}
      data-fast={state.fast}
      style={{
        "--drift": `${driftDuration(windSpeed) / speed}s`,
        "--slant": windSlant(windSpeed),
      }}
    >
      {aurora && <div aria-hidden="true" className="aurora" />}
      <SkyScenery condition={condition} isNight={phase === "night"} />
      {(condition === "clear" || condition === "partly-cloudy") && (
        <Constellation
          key={phase}
          night={phase === "night"}
          eclipse={state.eclipse}
          onToggle={() => {
            dispatch(
              phase === "night" && !state.eclipse ? { phase: "day" } : "eclipse"
            );
          }}
        />
      )}
      {condition === "storm" && <Lightning />}
      <div className="sky-copy grid justify-items-start gap-4 p-6 md:max-w-107 md:p-10">
        <p className="m-0 text-small">
          <button
            type="button"
            onClick={() => {
              dispatch({ phase: nextPhase });
            }}
          >
            <time>
              {state.phase !== null || aurora ? clocks[phase] : sky.time}
            </time>{" "}
            in New Zealand
          </button>
          {(weather !== null || simulated) && (
            <>
              <br />
              <button
                type="button"
                onClick={() => {
                  dispatch({ weather: nextWeather });
                }}
              >
                {weather &&
                  state.weather === null &&
                  `${Math.round(weather.temperature)}° and `}
                {aurora ? "Aurora Australis" : descriptions[condition]}
              </button>
            </>
          )}
          {simulated && (
            <button
              className="ml-2 text-xs underline"
              type="button"
              onClick={() => {
                dispatch("reset sky");
              }}
            >
              Preview · Reset
            </button>
          )}
        </p>
        <h1 className="m-0 text-hero font-semibold text-balance">
          My Name is Tito
        </h1>
        <p className="m-0 text-name">
          I&apos;m a developer from New Zealand. I build tools, services, and
          experiments around whatever has my attention.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-2">
          <Link className="button sky-button" to="/projects">
            See projects
          </Link>
          <Link className="button sky-button-quiet" to="/contact">
            Hit me up
          </Link>
        </div>
      </div>
      <SkyAvatar condition={condition} phase={phase} />
      {weather !== null && (
        <a
          className="sky-credit"
          href="https://open-meteo.com/"
          rel="noreferrer"
          target="_blank"
        >
          Weather by <span className="whitespace-nowrap">Open-Meteo</span>
        </a>
      )}
    </section>
  );
};

/** Renders the home page opening: Tito under New Zealand's current sky.
 * @param renderedAt - When the server rendered the page, in milliseconds.
 * @param weather - Hamilton's latest weather, when it is available.
 * @returns The introduction, local time and weather.
 */
export const SkyStage = ({
  renderedAt,
  weather,
}: {
  readonly renderedAt: number;
  readonly weather: Weather | null;
}) => {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, () =>
    Math.floor(renderedAt / minuteMs)
  );

  const now = minute * minuteMs;

  const isRecent =
    weather !== null && now - weather.observedAt < maxWeatherAgeMs;

  return <SkyScene sky={nzSkyAt(now)} weather={isRecent ? weather : null} />;
};
