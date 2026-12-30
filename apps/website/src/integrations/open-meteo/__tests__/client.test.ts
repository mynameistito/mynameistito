import { Effect, Layer } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { describe, expect, it } from "vitest";

import { OpenMeteo } from "@/integrations/open-meteo/client";
import { OpenMeteoError } from "@/integrations/open-meteo/errors";

const currentWithResponse = async (response: Response) => {
  const httpClient = HttpClient.make((request) =>
    Effect.succeed(HttpClientResponse.fromWeb(request, response))
  );

  const current = Effect.gen(function* loadCurrent() {
    const openMeteo = yield* OpenMeteo;

    return yield* openMeteo
      .current({ latitude: -37.79, longitude: 175.28 })
      .pipe(
        Effect.catchTag("OpenMeteoError", (failure) => Effect.succeed(failure))
      );
  }).pipe(
    Effect.provide(
      OpenMeteo.layerWithoutDependencies.pipe(
        Layer.provide(Layer.succeed(HttpClient.HttpClient, httpClient))
      )
    )
  );

  return await Effect.runPromise(current);
};

describe("Open-Meteo adapter", () => {
  it("reads the current conditions", async () => {
    const result = await currentWithResponse(
      Response.json({
        current: {
          temperature_2m: 23.8,
          weather_code: 61,
          wind_speed_10m: 18.3,
        },
      })
    );

    expect(result).toStrictEqual({
      temperature: 23.8,
      weatherCode: 61,
      windSpeed: 18.3,
    });
  });

  it.each([
    ["a failed request", new Response("busy", { status: 503 })],
    ["an unexpected payload", Response.json({ current: {} })],
  ])("reports %s as a typed failure", async (_, response) => {
    await expect(currentWithResponse(response)).resolves.toBeInstanceOf(
      OpenMeteoError
    );
  });
});
