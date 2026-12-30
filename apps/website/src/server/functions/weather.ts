import { createServerFn } from "@tanstack/react-start";
import { Effect } from "effect";

import { loadWeather } from "@/features/home/weather";
import { OpenMeteo } from "@/integrations/open-meteo/client";

/** Loads Hamilton's weather through a TanStack Start server function. */
export const getWeather = createServerFn({ method: "GET" }).handler(
  async () =>
    await Effect.runPromise(loadWeather().pipe(Effect.provide(OpenMeteo.layer)))
);
