import { Predicate } from "effect";

import { skyPhases } from "@/features/home/nz-sky";
import type { NzSky } from "@/features/home/nz-sky";
import { weatherConditions } from "@/features/home/weather-conditions";
import type { SkyWeather } from "@/features/home/weather-conditions";

/** Local effects the search palette can run. No user input is evaluated. */
export const commands = {
  "sv_gravity 0": "Float Tito and the clouds",
  "host_timescale 5": "Speed up the sky",
  noclip: "Let Tito escape",
  "weather storm": "Summon lightning",
  "time midnight": "Skip to midnight",
  "map nz_antipodes": "Turn the sky upside down",
  disconnect: "Restore the site",
} as const;

type Phase = NzSky["phase"];

type Weather = SkyWeather["condition"] | "aurora";

/** Session choices shared by the sky, avatar and palette. */
export interface Playground {
  readonly unlocked: boolean;
  readonly phase: Phase | null;
  readonly weather: Weather | null;
  readonly floating: boolean;
  readonly fast: boolean;
  readonly escaped: boolean;
  readonly flipped: boolean;
  readonly cloud: number | null;
  readonly bot: boolean;
  readonly eclipse: boolean;
}

/** Default state always follows the real sky. */
export const initialPlayground: Playground = {
  unlocked: false,
  phase: null,
  weather: null,
  floating: false,
  fast: false,
  escaped: false,
  flipped: false,
  cloud: null,
  bot: false,
  eclipse: false,
};

type Action =
  | keyof typeof commands
  | "sv_cheats 1"
  | { readonly live: number }
  | { readonly cloud: number | null }
  | "bot"
  | "reset sky"
  | "eclipse"
  | { readonly phase: Phase }
  | { readonly weather: Weather };

const resetSky = (state: Playground) => ({
  ...initialPlayground,
  unlocked: state.unlocked,
  bot: state.bot,
  cloud: state.cloud,
});

/** Identify a supported console action before dispatch.
 * @param value - The palette selection.
 * @returns Whether the value is a command.
 */
export const isCommand = (value: string): value is keyof typeof commands =>
  Object.hasOwn(commands, value);

const runCommand = (
  state: Playground,
  command: keyof typeof commands
): Playground => {
  switch (command) {
    case "disconnect": {
      return initialPlayground;
    }

    case "sv_gravity 0": {
      return { ...state, floating: !state.floating };
    }

    case "host_timescale 5": {
      return { ...state, fast: !state.fast };
    }

    case "noclip": {
      return { ...state, escaped: !state.escaped };
    }

    case "map nz_antipodes": {
      return { ...state, flipped: !state.flipped };
    }

    case "time midnight": {
      return { ...state, eclipse: false, phase: "night" };
    }

    case "weather storm": {
      return { ...state, eclipse: false, weather: "storm" };
    }

    default: {
      return state;
    }
  }
};

/** Apply local gestures and the finite set of unlocked commands.
 * @param state - Current session.
 * @param action - Gesture or console command.
 * @returns The next session.
 */
export const play = (state: Playground, action: Action): Playground => {
  if (!Predicate.isString(action)) {
    if ("live" in action) {
      return state.bot && action.live !== 1 ? { ...state, bot: false } : state;
    }

    if ("cloud" in action) {
      return { ...state, cloud: action.cloud };
    }

    if ("phase" in action) {
      return {
        ...state,
        eclipse: false,
        phase: action.phase,
        weather: state.weather === "aurora" ? "clear" : state.weather,
      };
    }

    return { ...state, eclipse: false, weather: action.weather };
  }

  if (isCommand(action)) {
    return state.unlocked ? runCommand(state, action) : state;
  }

  switch (action) {
    case "sv_cheats 1": {
      return { ...state, unlocked: true };
    }

    case "eclipse": {
      return { ...state, eclipse: !state.eclipse };
    }

    case "bot": {
      return { ...state, bot: !state.bot };
    }

    case "reset sky": {
      return resetSky(state);
    }

    default: {
      return state;
    }
  }
};

/** Resolve the hidden controls against live readings without changing the readings.
 * @param state - Current session.
 * @param sky - Local time.
 * @param weather - Current Hamilton weather when available.
 * @returns Visible scene and the choices to follow it.
 */
export const resolveSky = (
  state: Playground,
  sky: NzSky,
  weather: SkyWeather | null
) => {
  const phase =
    state.eclipse || state.weather === "aurora"
      ? "night"
      : (state.phase ?? sky.phase);

  const choice = state.weather ?? weather?.condition ?? "partly-cloudy";
  const aurora = choice === "aurora";

  const condition = aurora ? "clear" : choice;
  const next = weatherConditions[weatherConditions.indexOf(condition) + 1];

  const nextWeather: Weather =
    phase === "night" && condition === "storm" ? "aurora" : (next ?? "clear");

  const nextPhase = skyPhases[skyPhases.indexOf(phase) + 1] ?? "dawn";

  const simulated = [
    state.phase,
    state.weather,
    state.eclipse,
    state.fast,
    state.floating,
    state.flipped,
    state.escaped,
  ].some(Boolean);

  return { phase, condition, aurora, nextPhase, nextWeather, simulated };
};
