import { Data } from "effect";

/** A failed Open-Meteo request or invalid response payload. */
export class OpenMeteoError extends Data.TaggedError("OpenMeteoError")<{
  readonly cause: unknown;
}> {}
