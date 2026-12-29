import { useRouterState } from "@tanstack/react-router";
import { Effect } from "effect";
import { UsersRound } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

import { loadVisitorCounts } from "@/features/visitors/client";
import type { VisitorCounts } from "@/features/visitors/counting";
import { startVisitorHeartbeat } from "@/features/visitors/heartbeat";
import { getTurnstileSitekey } from "@/server/functions/contact-turnstile-config";

const VisitorCountsContext = createContext<VisitorCounts | undefined>(
  undefined
);

/** Tracks live sessions site-wide and shares counts with the profile UI.
 * @param props - The application subtree that can display visitor activity.
 * @returns The visitor counter context provider.
 */
export const VisitorTracker = ({ children }: { children: React.ReactNode }) => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const [counts, setCounts] = useState<VisitorCounts>();

  const [turnstileSitekey, setTurnstileSitekey] = useState<
    string | null | undefined
  >();

  useEffect(() => {
    let cancelled = false;

    const loadSitekey = async () => {
      try {
        const sitekey = await getTurnstileSitekey();

        if (!cancelled) {
          setTurnstileSitekey(sitekey);
        }
      } catch {
        if (!cancelled) {
          setTurnstileSitekey(null);
        }
      }
    };

    void loadSitekey();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () =>
      startVisitorHeartbeat(
        pathname,
        turnstileSitekey,
        async (key) =>
          await Effect.runPromise(loadVisitorCounts(pathname, key)),
        setCounts
      ),
    [pathname, turnstileSitekey]
  );

  return (
    <VisitorCountsContext.Provider value={counts}>
      {children}
    </VisitorCountsContext.Provider>
  );
};

/** States live, daily, and lifetime visitor counts in one sentence.
 * @returns The sentence, left empty until counts load.
 */
export const VisitorSummary = ({
  className,
}: {
  readonly className: string;
}) => {
  const counts = useContext(VisitorCountsContext);

  return (
    <p className={className}>
      {counts &&
        `${counts.live.toLocaleString()} here now, ${counts.daily.toLocaleString()} joined today, ${counts.total.toLocaleString()} visitors in total`}
    </p>
  );
};

/** Shows live, daily, and lifetime visitor counts in an expandable panel.
 * @returns The compact visitor activity disclosure.
 */
export const VisitorActivity = () => {
  const counts = useContext(VisitorCountsContext);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative w-fit">
      <button
        aria-controls="visitor-activity-details"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Hide visitor activity" : "View visitor activity"}
        className="flex h-9 items-center gap-2 px-2 text-muted transition-colors hover:text-accent"
        onClick={() => {
          setIsOpen((open) => !open);
        }}
        type="button"
      >
        <UsersRound aria-hidden="true" size={18} />
        {counts && <span>{counts.live.toLocaleString()}</span>}
      </button>
      {isOpen && (
        <div
          className="absolute top-full right-0 z-10 mt-2 min-w-48 rounded-control bg-surface p-4"
          id="visitor-activity-details"
        >
          <p className="m-0 text-sm font-medium text-text">Visitor activity</p>
          <p className="mt-2 mb-0 flex items-center justify-between gap-4 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-accent"
              />
              Here now
            </span>
            <span className="font-medium text-text">
              {counts ? counts.live.toLocaleString() : "—"}
            </span>
          </p>
          <p className="mt-1 mb-0 flex items-center justify-between gap-4 text-sm text-muted">
            <span>Joined today</span>
            <span className="font-medium text-text">
              {counts ? counts.daily.toLocaleString() : "—"}
            </span>
          </p>
          <p className="mt-1 mb-0 flex items-center justify-between gap-4 text-sm text-muted">
            <span>Total visitors</span>
            <span className="font-medium text-text">
              {counts ? counts.total.toLocaleString() : "—"}
            </span>
          </p>
        </div>
      )}
    </div>
  );
};
