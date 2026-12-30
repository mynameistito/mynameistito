import { hamilton } from "@/features/home/hamilton";

/** The parts of the day that decide how the home page's sky is painted. */
export const skyPhases = ["dawn", "day", "dusk", "night"] as const;

type SkyPhase = (typeof skyPhases)[number];

/** New Zealand's current sky and clock. */
export interface NzSky {
  readonly phase: SkyPhase;
  /** From the horizon (0) to the daytime position (1). */
  readonly sunHeight: number;
  /** From sunset (0) to the end of civil twilight (1), reversed at dawn. */
  readonly darkness: number;
  /** The local time, such as `3:24 pm`. */
  readonly time: string;
}

const timeFormat = new Intl.DateTimeFormat("en-NZ", {
  hour: "numeric",
  hour12: true,
  minute: "2-digit",
  timeZone: "Pacific/Auckland",
});

const j2000Ms = Date.UTC(2000, 0, 1, 12);
const dayMs = 86_400_000;
const twilightDegrees = 6;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Apparent sunset accounts for refraction and the sun's radius.
const horizon = Math.sin(toRadians(-0.833));
const twilight = Math.sin(toRadians(twilightDegrees));

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Finds the sun over Hamilton, using the Astronomical Almanac's approximation.
 * @param now - The moment to describe, in milliseconds.
 * @returns The sine of the sun's height and whether it is still climbing.
 */
const sunAt = (now: number) => {
  const days = (now - j2000Ms) / dayMs;
  const anomaly = toRadians(357.528 + 0.9856003 * days);

  const longitude = toRadians(
    280.46 +
      0.9856474 * days +
      1.915 * Math.sin(anomaly) +
      0.02 * Math.sin(2 * anomaly)
  );

  const tilt = toRadians(23.439);
  const declination = Math.asin(Math.sin(tilt) * Math.sin(longitude));

  const rightAscension = Math.atan2(
    Math.cos(tilt) * Math.sin(longitude),
    Math.cos(longitude)
  );

  const siderealTime = toRadians(
    280.46062 + 360.98564737 * days + hamilton.longitude
  );

  const hourAngle = siderealTime - rightAscension;
  const latitude = toRadians(hamilton.latitude);

  return {
    height:
      Math.sin(latitude) * Math.sin(declination) +
      Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    isRising: Math.sin(hourAngle) < 0,
  };
};

const phaseAt = (height: number, isRising: boolean): SkyPhase => {
  if (height > twilight) {
    return "day";
  }

  if (height < -twilight) {
    return "night";
  }

  return isRising ? "dawn" : "dusk";
};

/** Works out the sky and clock where Tito lives.
 * @param now - The moment to describe, in milliseconds.
 * @returns The New Zealand sky phase and local time.
 */
export const nzSkyAt = (now: number): NzSky => {
  const { height, isRising } = sunAt(now);

  return {
    phase: phaseAt(height, isRising),
    sunHeight: clamp((height - horizon) / (twilight - horizon)),
    darkness: clamp((horizon - height) / (horizon + twilight)),
    // Browsers and the server can differ in the space and case around am and pm.
    time: timeFormat.format(now).replaceAll(/\s/gu, " ").toLowerCase(),
  };
};
