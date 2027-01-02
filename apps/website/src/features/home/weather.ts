import { DateTime, Effect, Schema } from "effect";

import { getAppEnv } from "@/env";
import type { AppEnv } from "@/env";
import { hamilton } from "@/features/home/hamilton";
import { weatherConditions } from "@/features/home/weather-conditions";
import { OpenMeteo } from "@/integrations/open-meteo/client";

const WeatherSchema = Schema.Struct({
  condition: Schema.Literals(weatherConditions),
  /** When the conditions were fetched, in milliseconds. */
  observedAt: Schema.Number,
  temperature: Schema.Number,
  windSpeed: Schema.Number,
});

/** The saved reading, with when Open-Meteo was last asked for a newer one. */
const SnapshotSchema = Schema.Struct({
  checkedAt: Schema.Number,
  lastScheduledTime: Schema.optional(Schema.Number),
  weather: WeatherSchema,
});

/** Hamilton's weather, reduced to what the home page draws. */
export type Weather = typeof WeatherSchema.Type;

const snapshotKey = "weather:hamilton:v2";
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
      : yield* Schema.decodeUnknownEffect(
          Schema.fromJsonString(SnapshotSchema)
        )(text);
  },
  Effect.orElseSucceed(() => null)
);

/** Loads Hamilton's weather and refreshes the shared reading when due.
 * @param bindings - Application bindings, defaulting to the current runtime.
 * @param options - The scheduled tick, when called by the Worker cron.
 * @returns The latest weather, an older reading if the request fails, or `null`.
 */
export const loadWeather = Effect.fn("loadWeather")(function* loadWeather(
  bindings?: AppEnv,
  options?: { readonly scheduledTime: number }
) {
  const env = bindings ?? (yield* getAppEnv());
  const stored = yield* readStored(env);
  const now = (yield* DateTime.now).epochMilliseconds;
  const scheduledTime = options?.scheduledTime;
  const lastScheduledTime = stored?.lastScheduledTime;

  if (stored !== null) {
    const canReuse =
      scheduledTime === undefined
        ? now - stored.checkedAt < refreshIntervalMs
        : lastScheduledTime !== undefined && lastScheduledTime >= scheduledTime;

    if (canReuse) {
      return stored.weather;
    }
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

  const weather = latest ?? stored?.weather ?? null;

  if (weather === null) {
    return null;
  }

  // Saved after a failure too, so an outage doesn't slow down every visit.
  const snapshot: typeof SnapshotSchema.Type = {
    checkedAt: now,
    lastScheduledTime: scheduledTime ?? lastScheduledTime,
    weather,
  };

  yield* Effect.tryPromise(async () => {
    await env.OPEN_SOURCE_KV?.put(snapshotKey, JSON.stringify(snapshot));
  }).pipe(Effect.ignore);

  return weather;
});
