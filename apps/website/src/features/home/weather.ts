import { DateTime, Effect, Schema } from "effect";

import { getAppEnv } from "@/env";
import type { AppEnv } from "@/env";
import { hamilton } from "@/features/home/hamilton";
import { OpenMeteo } from "@/integrations/open-meteo/client";

const WeatherSchema = Schema.Struct({
  condition: Schema.Literals([
    "clear",
    "partly-cloudy",
    "overcast",
    "fog",
    "rain",
    "snow",
    "storm",
  ]),
  /** When the conditions were fetched, in milliseconds. */
  observedAt: Schema.Number,
  temperature: Schema.Number,
  windSpeed: Schema.Number,
});

/** Hamilton's weather, reduced to what the home page draws. */
export type Weather = typeof WeatherSchema.Type;

const snapshotKey = "weather:hamilton:v1";
const refreshIntervalMs = 15 * 60 * 1000;
const requestTimeout = "1500 millis";

/** Reduces a WMO weather interpretation code to a drawable condition.
 * @param code - The WMO code reported for the current conditions.
 * @returns The matching condition.
 */
export const conditionFor = (code: number): Weather["condition"] => {
  if (code >= 95) {
    return "storm";
  }

  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return "snow";
  }

  if (code >= 51) {
    return "rain";
  }

  if (code >= 45) {
    return "fog";
  }

  if (code === 3) {
    return "overcast";
  }

  return code === 2 ? "partly-cloudy" : "clear";
};

const readStored = Effect.fn("readStoredWeather")(
  function* readStored(env: AppEnv) {
    const text = yield* Effect.tryPromise(
      async () => (await env.OPEN_SOURCE_KV?.get(snapshotKey, "text")) ?? null
    );

    return text === null
      ? null
      : yield* Schema.decodeUnknownEffect(Schema.fromJsonString(WeatherSchema))(
          text
        );
  },
  Effect.orElseSucceed(() => null)
);

/** Loads Hamilton's weather, asking Open-Meteo at most every 15 minutes.
 * @returns The latest weather, an older reading if the request fails, or `null`.
 */
export const loadWeather = Effect.fn("loadWeather")(function* loadWeather(
  bindings?: AppEnv
) {
  const env = bindings ?? (yield* getAppEnv());
  const stored = yield* readStored(env);
  const now = (yield* DateTime.now).epochMilliseconds;

  if (stored !== null && now - stored.observedAt < refreshIntervalMs) {
    return stored;
  }

  const openMeteo = yield* OpenMeteo;

  const latest = yield* openMeteo.current(hamilton).pipe(
    Effect.timeout(requestTimeout),
    Effect.map(({ temperature, weatherCode, windSpeed }): Weather => ({
      condition: conditionFor(weatherCode),
      observedAt: now,
      temperature,
      windSpeed,
    })),
    Effect.catch((error) => {
      console.warn("[weather] Unable to load the current weather.", {
        error: error._tag,
      });

      return Effect.succeed(null);
    })
  );

  if (latest === null) {
    return stored;
  }

  yield* Effect.tryPromise(async () => {
    await env.OPEN_SOURCE_KV?.put(snapshotKey, JSON.stringify(latest));
  }).pipe(Effect.ignore);

  return latest;
});
