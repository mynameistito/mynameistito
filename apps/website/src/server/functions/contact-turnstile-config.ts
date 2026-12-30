import { createServerFn } from "@tanstack/react-start";
import { Effect, Option } from "effect";

import { getAppEnv } from "@/env";

/** Loads the public Turnstile sitekey for client-side token requests. */
const getTurnstileSitekey = createServerFn({
  method: "GET",
}).handler(
  async () =>
    await Effect.runPromise(
      Effect.gen(function* loadSitekey() {
        const loadedEnv = yield* getAppEnv().pipe(Effect.option);

        if (Option.isNone(loadedEnv)) {
          return null;
        }

        return loadedEnv.value.TURNSTILE_SITEKEY ?? null;
      })
    )
);

/** Shared fallback for optional browser features when verification is unavailable. */
export const loadTurnstileSitekey = Effect.tryPromise(
  async () => await getTurnstileSitekey()
).pipe(Effect.orElseSucceed(() => null));
