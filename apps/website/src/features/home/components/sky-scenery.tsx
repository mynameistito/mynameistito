import type { SkyWeather } from "@/features/home/weather-conditions";

type Condition = SkyWeather["condition"];

const stars = [
  [505, 60],
  [585, 28],
  [650, 96],
  [470, 150],
  [540, 210],
  [845, 40],
  [890, 130],
  [430, 36],
  [610, 160],
  [400, 250],
] as const;

/** Pixel clouds, drawn from their own top left corner. */
const cloudArt = [
  { body: "M0 24h40V0h72v24h56v32H0z", shade: "M0 46h168v10H0z" },
  { body: "M0 20h32V0h64v20h48v28H0z", shade: "M0 40h144v8H0z" },
  { body: "M0 22h36V0h60v22h44v30H0z", shade: "M0 43h140v9H0z" },
] as const;

/** Where each cloud starts, and how long it takes to cross relative to others. */
const clouds = [
  { pace: 1, art: 0, start: 0.62, y: 60 },
  { pace: 1.35, art: 2, start: 0.49, y: 308 },
  { pace: 1.2, art: 1, start: 0.84, y: 32 },
  { pace: 1.1, art: 1, start: 0.3, y: 130 },
  { pace: 0.9, art: 0, start: 0.12, y: 24 },
  { pace: 1.25, art: 2, start: 0.72, y: 180 },
  { pace: 1.05, art: 0, start: 0.44, y: 10 },
] as const;

const cloudCounts: Record<Condition, number> = {
  clear: 1,
  fog: 3,
  overcast: 7,
  "partly-cloudy": 3,
  rain: 7,
  snow: 6,
  storm: 7,
};

const Cloud = ({ art, pace, start, y }: (typeof clouds)[number]) => (
  <g className="sky-cloud" style={{ "--pace": pace, "--start": start }}>
    <g transform={`translate(0 ${y})`}>
      <path d={cloudArt[art].body} fill="var(--cloud)" />
      <path d={cloudArt[art].shade} fill="var(--cloud-shade)" />
    </g>
  </g>
);

const Rain = () => (
  <>
    <pattern
      height="120"
      id="sky-rain"
      patternUnits="userSpaceOnUse"
      width="96"
    >
      <path
        d="M8 10h3v20H8zM56 0h3v16h-3zM32 48h3v22h-3zM80 38h3v16h-3zM14 84h3v16h-3zM62 78h3v22h-3z"
        fill="var(--rain)"
      />
    </pattern>
    <rect
      className="sky-rain"
      fill="url(#sky-rain)"
      height="600"
      width="920"
      y="-120"
    />
  </>
);

const Snow = () => (
  <>
    <pattern
      height="160"
      id="sky-snow"
      patternUnits="userSpaceOnUse"
      width="140"
    >
      <path
        d="M12 14h6v6h-6zM84 2h5v5h-5zM52 52h6v6h-6zM118 66h5v5h-5zM24 104h5v5h-5zM92 118h6v6h-6z"
        fill="var(--snow)"
      />
    </pattern>
    <rect
      className="sky-snow"
      fill="url(#sky-snow)"
      height="640"
      width="920"
      y="-160"
    />
  </>
);

const Fog = () => (
  <g fill="var(--cloud)">
    <path className="sky-fog" d="M-80 120h1080v36H-80z" />
    <path className="sky-fog" d="M-80 214h1080v52H-80z" />
    <path className="sky-fog" d="M-80 330h1080v70H-80z" />
  </g>
);

/** Draws the sky behind Tito for the time of day and weather.
 * @param condition - The weather to draw.
 * @param isNight - Whether to draw the moon and stars.
 * @returns The decorative scenery.
 */
export const SkyScenery = ({
  condition,
  isNight,
}: {
  readonly condition: Condition;
  readonly isNight: boolean;
}) => {
  const isOpenSky = condition === "clear" || condition === "partly-cloudy";

  return (
    <svg
      aria-hidden="true"
      className="sky-scenery"
      preserveAspectRatio="xMaxYMin slice"
      viewBox="0 0 920 460"
    >
      {isOpenSky &&
        isNight &&
        stars.map(([x, y]) => (
          <rect
            fill="var(--sky-ink)"
            height="4"
            key={`${x}-${y}`}
            width="4"
            x={x}
            y={y}
          />
        ))}
      {isOpenSky && (
        <path
          className="sky-glow"
          d={
            isNight
              ? "M464 40h32v8h-16v8h-8v24h8v8h16v8h-32v-8h-8v-8h-8V56h8v-8h8z"
              : "M456 40h40v8h8v40h-8v8h-40v-8h-8V48h8z"
          }
          fill="var(--sun)"
        />
      )}
      {clouds.slice(0, cloudCounts[condition]).map((cloud) => (
        <Cloud {...cloud} key={cloud.start} />
      ))}
      {condition === "fog" && <Fog />}
      {condition === "storm" && (
        <path
          className="sky-bolt sky-glow"
          d="M492 116h28l-16 40h20l-44 68 12-48h-20z"
          fill="var(--bolt)"
        />
      )}
      {(condition === "rain" || condition === "storm") && <Rain />}
      {condition === "snow" && <Snow />}
    </svg>
  );
};
