/** Every kind of weather the home page can draw. */
export const weatherConditions = [
  "clear",
  "partly-cloudy",
  "overcast",
  "fog",
  "rain",
  "snow",
  "storm",
] as const;

/** The weather details the sky needs, whether live or chosen for a test. */
export interface SkyWeather {
  readonly condition: (typeof weatherConditions)[number];
  readonly temperature: number;
  /** Wind speed in kilometres per hour. */
  readonly windSpeed: number;
}
