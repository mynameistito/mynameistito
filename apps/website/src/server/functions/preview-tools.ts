import { createServerFn } from "@tanstack/react-start";
import { Effect } from "effect";

import { arePreviewToolsEnabled, getAppEnv } from "@/env";

/** Checks whether this deployment may show its test pages. */
export const getPreviewToolsEnabled = createServerFn({
  method: "GET",
}).handler(
  async () =>
    await Effect.runPromise(
      getAppEnv().pipe(Effect.map(arePreviewToolsEnabled))
    )
);
