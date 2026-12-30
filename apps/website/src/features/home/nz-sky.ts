/** The part of the day that decides how the home page's sky is painted. */
type SkyPhase = "dawn" | "day" | "dusk" | "night";

/** New Zealand's current sky and clock. */
interface NzSky {
  readonly phase: SkyPhase;
  /** The local time, such as `3:24 pm`. */
  readonly time: string;
}

const timeZone = "Pacific/Auckland";

const hourFormat = new Intl.DateTimeFormat("en-NZ", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone,
});

const timeFormat = new Intl.DateTimeFormat("en-NZ", {
  hour: "numeric",
  hour12: true,
  minute: "2-digit",
  timeZone,
});

const phaseAt = (hour: number): SkyPhase => {
  if (hour >= 6 && hour < 8) {
    return "dawn";
  }

  if (hour >= 8 && hour < 18) {
    return "day";
  }

  return hour >= 18 && hour < 21 ? "dusk" : "night";
};

/** Works out the sky and clock where Tito lives.
 * @param now - The moment to describe, in milliseconds.
 * @returns The New Zealand sky phase and local time.
 */
export const nzSkyAt = (now: number): NzSky => ({
  phase: phaseAt(Number(hourFormat.format(now))),
  // Browsers and the server can differ in the space and case around am and pm.
  time: timeFormat.format(now).replaceAll(/\s/gu, " ").toLowerCase(),
});
