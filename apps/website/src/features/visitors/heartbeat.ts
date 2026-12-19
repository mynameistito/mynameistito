import { constVoid } from "effect/Function";

import type { VisitorCounts } from "@/features/visitors/counting";

const heartbeatIntervalMs = 30 * 1000;

const runWithHeartbeatGuard = async <A>(
  guard: { active: boolean },
  task: () => Promise<A>
): Promise<A | null> => {
  if (guard.active) {
    return null;
  }

  guard.active = true;

  try {
    return await task();
  } catch {
    return null;
  } finally {
    guard.active = false;
  }
};

/** Start a route's visitor heartbeat and return its cleanup function.
 * @param pathname - The current route.
 * @param sitekey - The Turnstile key, when available.
 * @param load - Request counts for this route using the available key.
 * @param setCounts - Publish results while the tracker is mounted.
 * @returns Cleanup that stops polling and ignores late responses.
 */
export const startVisitorHeartbeat = (
  pathname: string,
  sitekey: string | null | undefined,
  load: (key: string) => Promise<VisitorCounts | null>,
  setCounts: (counts: VisitorCounts) => void
) => {
  if (
    sitekey === null ||
    sitekey === undefined ||
    pathname === "/blog" ||
    pathname.startsWith("/blog/")
  ) {
    return constVoid;
  }

  let cancelled = false;

  const heartbeatGuard = { active: false };

  const trackHeartbeat = async () => {
    const value = await runWithHeartbeatGuard(
      heartbeatGuard,
      async () => await load(sitekey)
    );

    if (!cancelled && value) {
      setCounts(value);
    }
  };

  const interval = window.setInterval(() => {
    if (document.visibilityState === "visible") {
      void trackHeartbeat();
    }
  }, heartbeatIntervalMs);

  void trackHeartbeat();

  return () => {
    cancelled = true;

    window.clearInterval(interval);
  };
};
