import { constVoid } from "effect/Function";
import { createContext, useContext, useMemo, useReducer } from "react";
import type { ReactNode, Dispatch } from "react";

import { initialPlayground, play } from "@/features/secrets/playground";

const PlaygroundContext = createContext<{
  state: typeof initialPlayground;
  dispatch: Dispatch<Parameters<typeof play>[1]>;
}>({
  state: initialPlayground,
  dispatch: constVoid,
});

/** Read the current tab's effects and send gestures.
 * @returns The current state and dispatcher.
 */
export const usePlayground = () => useContext(PlaygroundContext);

/** Keeps discoveries across client navigation, never across visitors.
 * @param props - The site shell.
 * @returns The interactive site.
 */
export const PlaygroundProvider = ({
  children,
}: {
  readonly children: ReactNode;
}) => {
  const [state, dispatch] = useReducer(play, initialPlayground);
  const value = useMemo(() => ({ state, dispatch }), [state]);

  return (
    <PlaygroundContext.Provider value={value}>
      {children}
    </PlaygroundContext.Provider>
  );
};
