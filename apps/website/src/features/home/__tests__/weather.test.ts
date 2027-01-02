import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";

import { createAppEnv } from "@/env";
import { conditionFor, loadWeather } from "@/features/home/weather";
import { OpenMeteo } from "@/integrations/open-meteo/client";
import type { CurrentConditions } from "@/integrations/open-meteo/client";
import { OpenMeteoError } from "@/integrations/open-meteo/errors";

const key = "weather:hamilton:v2";
const minuteMs = 60_000;
const now = Date.UTC(2026, 0, 1);

const storedWeather = (ageMs: number) => ({
  checkedAt: now - ageMs,
  weather: {
    condition: "fog",
    observedAt: now - ageMs,
    temperature: 8,
    windSpeed: 3,
  },
});

const load = async (
  stored: string | null,
  conditions: CurrentConditions | null,
  options?: { readonly scheduledTime: number }
) => {
  const values = new Map<string, string>(
    stored === null ? [] : [[key, stored]]
  );

  let requests = 0;

  const env = createAppEnv({
    OPEN_SOURCE_KV: {
      get: async (name) => await Promise.resolve(values.get(name) ?? null),
      put: async (name, value) => {
        await Promise.resolve();
        values.set(name, value);
      },
    },
  });

  const openMeteo = OpenMeteo.of({
    current: () => {
      requests += 1;

      return conditions === null
        ? Effect.fail(new OpenMeteoError({ cause: "offline" }))
        : Effect.succeed(conditions);
    },
  });

  const weather = await Effect.runPromise(
    TestClock.setTime(now).pipe(
      Effect.andThen(loadWeather(env, options)),
      Effect.provideService(OpenMeteo, openMeteo),
      Effect.provide(TestClock.layer())
    )
  );

  return { requests, weather, saved: values.get(key) };
};

const rainy = { temperature: 14, weatherCode: 61, windSpeed: 20 };

describe("Hamilton's weather", () => {
  it.each([
    [0, "clear"],
    [2, "partly-cloudy"],
    [3, "overcast"],
    [45, "fog"],
    [53, "rain"],
    [75, "snow"],
    [81, "rain"],
    [86, "snow"],
    [95, "storm"],
  ])("reads WMO code %i as %s", (code, condition) => {
    expect(conditionFor(code)).toBe(condition);
  });

  it("reuses a recent reading", async () => {
    const stored = storedWeather(5 * minuteMs);
    const result = await load(JSON.stringify(stored), rainy);

    expect(result.weather).toStrictEqual(stored.weather);
    expect(result.requests).toBe(0);
  });

  it("refreshes when the previous tick ran after the next one was due", async () => {
    const previousTick = now - 15 * minuteMs - 1000;

    const previous = await load(
      null,
      { ...rainy, weatherCode: 0 },
      {
        scheduledTime: previousTick,
      }
    );

    const options = { scheduledTime: previousTick + 15 * minuteMs };
    const refreshed = await load(previous.saved ?? null, rainy, options);

    expect(refreshed.requests).toBe(1);
    expect(refreshed.weather).toMatchObject({ condition: "rain" });

    const repeated = await load(refreshed.saved ?? null, rainy, options);

    expect(repeated.requests).toBe(0);
    expect(repeated.weather).toStrictEqual(refreshed.weather);
  });

  it.each([
    ["an old", JSON.stringify(storedWeather(20 * minuteMs))],
    ["an invalid", "{"],
    ["a missing", null],
  ])("replaces %s reading and stores the new one", async (_, stored) => {
    const { saved, weather } = await load(stored, rainy);

    expect(weather).toMatchObject({ condition: "rain", temperature: 14 });
    expect(JSON.parse(saved ?? "")).toMatchObject({ weather });
  });

  it("falls back to the old reading when the request fails", async () => {
    const stored = storedWeather(20 * minuteMs);
    const withStored = await load(JSON.stringify(stored), null);
    const withoutStored = await load(null, null);

    expect(withStored.weather).toStrictEqual(stored.weather);
    expect(withoutStored.weather).toBeNull();

    // The next visit reuses the old reading instead of waiting on the outage.
    const nextVisit = await load(withStored.saved ?? null, null);

    expect(nextVisit.weather).toStrictEqual(stored.weather);
    expect(nextVisit.requests).toBe(0);
  });
});
