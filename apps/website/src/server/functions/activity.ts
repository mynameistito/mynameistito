import { createServerFn } from "@tanstack/react-start";
import { Effect } from "effect";

import { loadActivity } from "@/features/home/activity";

/** Loads the home page totals through a TanStack Start server function. */
export const getActivity = createServerFn({ method: "GET" }).handler(
  async () => await Effect.runPromise(loadActivity())
);
