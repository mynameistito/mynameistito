import { Option, Schema } from "effect";

import { skyPhases } from "@/features/home/nz-sky";
import type { NzSky } from "@/features/home/nz-sky";
import type { SkyWeather } from "@/features/home/weather-conditions";
import { weatherConditions } from "@/features/home/weather-conditions";

/** Weather choices, where `none` stands for a failed weather request. */
export const previewWeathers = [...weatherConditions, "none"] as const;

/** Wind choices for the preview, from still air to a gale. */
export const previewWinds = ["calm", "breezy", "gale"] as const;

export { skyPhases as previewTimes } from "@/features/home/nz-sky";

/** The sky chosen on the test page, kept in its URL. */
export interface SkyPreview {
  readonly time: NzSky["phase"];
  readonly weather: (typeof previewWeathers)[number];
  readonly wind: (typeof previewWinds)[number];
}

const clocks: Record<NzSky["phase"], string> = {
  dawn: "6:00 am",
  day: "2:00 pm",
  dusk: "8:45 pm",
  night: "11:00 pm",
};

const windSpeeds: Record<SkyPreview["wind"], number> = {
  breezy: 20,
  calm: 2,
  gale: 70,
};

/** Checks the lock on the test page. Pull request builds set the variable, and
 * production builds never do.
 * @returns Whether this build may show the test page.
 */
export const isSkyPreviewEnabled = (): boolean =>
  import.meta.env.DEV || import.meta.env.VITE_PREVIEW_TOOLS === "enabled";

/** The choices as they arrive in the URL, before validation. */
export interface SkyPreviewSearch {
  readonly time?: unknown;
  readonly weather?: unknown;
  readonly wind?: unknown;
}

/** The scene the home page would receive for a choice. */
interface PreviewScene {
  readonly sky: NzSky;
  readonly weather: SkyWeather | null;
}

const decodeTime = Schema.decodeUnknownOption(Schema.Literals(skyPhases));

const decodeWeather = Schema.decodeUnknownOption(
  Schema.Literals(previewWeathers)
);

const decodeWind = Schema.decodeUnknownOption(Schema.Literals(previewWinds));

/** Reads the chosen sky from the URL, replacing anything unknown.
 * @param search - The page's search parameters.
 * @returns A complete choice.
 */
export const parseSkyPreview = (search: SkyPreviewSearch): SkyPreview => ({
  time: Option.getOrElse(decodeTime(search.time), () => "day"),
  weather: Option.getOrElse(decodeWeather(search.weather), () => "clear"),
  wind: Option.getOrElse(decodeWind(search.wind), () => "breezy"),
});

/** Turns a choice into the sky and weather the home page would receive.
 * @param preview - The chosen sky.
 * @returns The matching sky and weather.
 */
export const skyForPreview = ({
  time,
  weather,
  wind,
}: SkyPreview): PreviewScene => ({
  sky: { phase: time, time: clocks[time] },
  weather:
    weather === "none"
      ? null
      : {
          condition: weather,
          temperature: weather === "snow" ? 0 : 15,
          windSpeed: windSpeeds[wind],
        },
});
