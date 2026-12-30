import { useState } from "react";

import type { NzSky } from "@/features/home/nz-sky";
import type { SkyWeather } from "@/features/home/weather-conditions";
import { Headphones } from "@/features/secrets/components/headphones";
import { usePlayground } from "@/features/secrets/components/playground";

const accessories = {
  sunglasses: (
    <g transform="rotate(-22 48 67)">
      <path
        fill="var(--ink)"
        d="M5 58h86v4h-5v10h-4v4H58v-4h-4V64H42v8h-4v4H14v-4h-4V62H5z"
      />
      <path
        stroke="var(--glint)"
        strokeWidth="2.5"
        d="M18 70l7-7m0 7 7-7m30 7 7-7m0 7 7-7"
      />
    </g>
  ),
  umbrella: (
    <g transform="rotate(-10 55 20)">
      <path
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        d="M12 17v50h-5v-5"
      />
      <path fill="var(--coral)" d="M-2 20v-6h6V8h7V3h9v-4h14v4h8v5h8v6h5v6z" />
      <path fill="var(--gold)" d="M14 20v-7h4V6h5V1h7v5h5v7h4v7z" />
    </g>
  ),
  beanie: (
    <g transform="rotate(-21 42 17)">
      <path
        fill="var(--coral)"
        d="M13 23V11h5V6h9V1h11v-7h10v7h11v5h9v6h5v11z"
      />
      <path fill="var(--gold)" d="M9 18h68v9H9zM37-10h12V1H37z" />
      <path
        stroke="var(--brick)"
        strokeWidth="2"
        d="M30 8v10m12-13v13M54 8v10"
      />
    </g>
  ),
  coffee: (
    <g transform="translate(18 66)">
      <path
        stroke="var(--glint)"
        strokeWidth="1.4"
        fill="none"
        d="M5 0v-4h2v-5m5 9v-5h2v-5"
      />
      <path fill="var(--mug)" d="M0 2h20v5h6v9h-7v4H2v-4H0z" />
      <path fill="var(--coffee)" d="M2 3h16v3H2z" />
      <path
        fill="var(--glint)"
        d="M20 9h4v5h-4zM6 10h3V8h3v2h3v3h-3v3H9v-3H6z"
      />
    </g>
  ),
};

const outfitFor = (
  condition: SkyWeather["condition"],
  phase: NzSky["phase"]
) => {
  if (condition === "rain" || condition === "storm") {
    return "umbrella";
  }

  if (condition === "snow" || condition === "fog" || phase === "night") {
    return "beanie";
  }

  return phase === "dawn" ? "coffee" : "sunglasses";
};

/** Tap five times to dress for the current weather, then once to stow.
 * @param props - The visible sky.
 * @returns Tito in the foreground.
 */
export const SkyAvatar = ({
  condition,
  phase,
}: {
  readonly condition: SkyWeather["condition"];
  readonly phase: NzSky["phase"];
}) => {
  const [taps, setTaps] = useState(0);
  const { state } = usePlayground();
  const outfit = outfitFor(condition, phase);
  const dressed = taps === 5;

  return (
    <div
      className="sky-avatar"
      data-floating={state.floating}
      data-escaped={state.escaped}
    >
      <button
        type="button"
        className="sky-head"
        aria-label={dressed ? `Stow Tito’s ${outfit}` : "Tap Tito"}
        aria-pressed={dressed}
        onClick={() => {
          setTaps((count) => (count + 1) % 6);
        }}
      >
        <img
          alt=""
          draggable={false}
          fetchPriority="high"
          height="1194"
          src="/assets/avatar-cutout.webp"
          width="1200"
        />
        {dressed && (
          <svg
            aria-hidden="true"
            className="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 100 100"
          >
            {accessories[outfit]}
          </svg>
        )}
      </button>
      <Headphones />
    </div>
  );
};
