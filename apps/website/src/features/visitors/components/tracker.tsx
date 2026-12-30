import { useRouterState } from "@tanstack/react-router";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { Effect } from "effect";
import { UsersRound } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

import { usePlayground } from "@/features/secrets/components/playground";
import { loadVisitorCounts } from "@/features/visitors/client";
import type { VisitorCounts } from "@/features/visitors/counting";
import { startVisitorHeartbeat } from "@/features/visitors/heartbeat";
import { getTurnstileSitekey } from "@/server/functions/contact-turnstile-config";

const VisitorCountsContext = createContext<VisitorCounts | undefined>(
  undefined
);

/** Read the real counts without adding simulated players.
 * @returns The last successful heartbeat, if available.
 */
export const useVisitorCounts = () => useContext(VisitorCountsContext);

const BotControl = () => {
  const counts = useVisitorCounts();
  const { state, dispatch } = usePlayground();

  if (counts?.live !== 1) {
    return null;
  }

  return (
    <button
      className="link-accent mt-2 block text-small"
      type="button"
      onClick={() => {
        dispatch("bot");
      }}
    >
      {state.bot ? "[BOT] Tito · Disconnect" : "Add bot"}
    </button>
  );
};

/** Tracks live sessions site-wide and shares counts with the profile UI.
 * @param props - The application subtree that can display visitor activity.
 * @returns The visitor counter context provider.
 */
export const VisitorTracker = ({ children }: { children: React.ReactNode }) => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const [counts, setCounts] = useState<VisitorCounts>();
  const { dispatch } = usePlayground();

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
        (next) => {
          setCounts(next);
          dispatch({ live: next.live });
        }
      ),
    [dispatch, pathname, turnstileSitekey]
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
    <div className={className}>
      {counts &&
        `${counts.live.toLocaleString()} here now, ${counts.daily.toLocaleString()} joined today, ${counts.total.toLocaleString()} visitors in total`}
      <BotControl />
    </div>
  );
};

/** Shows live, daily, and lifetime visitor counts in a popover.
 * @returns The compact visitor activity disclosure.
 */
export const VisitorActivity = () => {
  const counts = useContext(VisitorCountsContext);

  const rows = [
    { label: "Here now", value: counts?.live },
    { label: "Joined today", value: counts?.daily },
    { label: "Total visitors", value: counts?.total },
  ];

  return (
    <Popover>
      <PopoverTrigger
        aria-label="View visitor activity"
        className="icon-button grid-flow-col gap-2 px-2.5"
      >
        <UsersRound aria-hidden="true" size={18} />
        {counts && <span>{counts.live.toLocaleString()}</span>}
      </PopoverTrigger>
      <PopoverContent className="popup w-56 p-4" side="top" sideOffset={8}>
        <PopoverTitle className="m-0 text-small font-semibold">
          Visitors
        </PopoverTitle>
        <dl className="m-0 mt-2 grid gap-1 text-small">
          {rows.map((row) => (
            <div className="flex justify-between gap-4" key={row.label}>
              <dt className="text-muted">{row.label}</dt>
              <dd className="m-0 tabular-nums">
                {row.value?.toLocaleString() ?? "—"}
              </dd>
            </div>
          ))}
        </dl>
        <BotControl />
      </PopoverContent>
    </Popover>
  );
};
