import { Link } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";

import { SkyScenery } from "@/features/home/components/sky-scenery";
import { nzSkyAt } from "@/features/home/nz-sky";
import type { NzSky } from "@/features/home/nz-sky";
import type { Weather } from "@/features/home/weather";
import type { SkyWeather } from "@/features/home/weather-conditions";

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
  `${Math.round(Math.max(20, 1600 / (windSpeed + 12)))}s`;

/** Turns wind speed into how far rain and snow lean.
 * @param windSpeed - The wind speed in kilometres per hour.
 * @returns The lean as a CSS angle.
 */
const windSlant = (windSpeed: number) =>
  `${Math.round(Math.min(windSpeed / 2, 30))}deg`;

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
  const condition = weather?.condition ?? "partly-cloudy";
  const windSpeed = weather?.windSpeed ?? 15;

  return (
    <section aria-label="Introduction" className="grid gap-3">
      <div
        className="sky rounded-3xl md:min-h-115"
        data-phase={sky.phase}
        data-weather={condition}
        style={{
          "--drift": driftDuration(windSpeed),
          "--slant": windSlant(windSpeed),
        }}
      >
        <SkyScenery condition={condition} isNight={sky.phase === "night"} />
        <div className="sky-copy grid justify-items-start gap-4 p-6 md:max-w-107 md:p-10">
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
        <img
          alt=""
          className="sky-avatar"
          fetchPriority="high"
          height="1194"
          src="/assets/avatar-cutout.webp"
          width="1200"
        />
      </div>
      <p className="m-0 text-small text-muted">
        It&apos;s <time>{sky.time}</time>
        {weather !== null &&
          `, ${Math.round(weather.temperature)}° and ${descriptions[weather.condition]}`}{" "}
        in New Zealand right now.
        {weather !== null && (
          <>
            {" "}
            <a
              className="underline"
              href="https://open-meteo.com/"
              rel="noreferrer"
              target="_blank"
            >
              Weather by Open-Meteo
            </a>
          </>
        )}
      </p>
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
