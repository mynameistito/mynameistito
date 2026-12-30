import { Context, Effect, Layer, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientResponse } from "effect/http";

import { OpenMeteoError } from "@/integrations/open-meteo/errors";

/** A place to look up, in decimal degrees. */
interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/** The current conditions reported for a place. */
export interface CurrentConditions {
  readonly temperature: number;
  /** The WMO weather interpretation code. */
  readonly weatherCode: number;
  /** Wind speed in kilometres per hour. */
  readonly windSpeed: number;
}

const ForecastResponseSchema = Schema.Struct({
  current: Schema.Struct({
    temperature_2m: Schema.Number,
    weather_code: Schema.Int,
    wind_speed_10m: Schema.Number,
  }),
});

/** Open-Meteo capability used for the home page's weather. */
export class OpenMeteo extends Context.Service<
  OpenMeteo,
  {
    readonly current: (
      place: Coordinates
    ) => Effect.Effect<CurrentConditions, OpenMeteoError>;
  }
>()("website/provider/OpenMeteo") {
  /** Builds the adapter while retaining its HttpClient requirement. */
  static readonly layerWithoutDependencies = Layer.effect(
    OpenMeteo,
    Effect.gen(function* makeOpenMeteo() {
      const client = yield* HttpClient.HttpClient;

      const current = Effect.fn("OpenMeteo.current")(
        function* current(place: Coordinates) {
          const url = new URL("https://api.open-meteo.com/v1/forecast");
          url.searchParams.set("latitude", String(place.latitude));
          url.searchParams.set("longitude", String(place.longitude));

          url.searchParams.set(
            "current",
            "temperature_2m,weather_code,wind_speed_10m"
          );

          const response = yield* client
            .pipe(HttpClient.filterStatusOk)
            .get(url.toString());

          const body = yield* HttpClientResponse.schemaBodyJson(
            ForecastResponseSchema
          )(response);

          return {
            temperature: body.current.temperature_2m,
            weatherCode: body.current.weather_code,
            windSpeed: body.current.wind_speed_10m,
          };
        },
        Effect.mapError((cause) => new OpenMeteoError({ cause }))
      );

      return OpenMeteo.of({ current });
    })
  );

  /** Builds the adapter with the platform Fetch implementation. */
  static readonly layer = OpenMeteo.layerWithoutDependencies.pipe(
    Layer.provide(FetchHttpClient.layer)
  );
}
