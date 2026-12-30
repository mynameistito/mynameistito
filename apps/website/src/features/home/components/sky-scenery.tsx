import { useState } from "react";
import type { PointerEvent } from "react";
import { createPortal } from "react-dom";

import type { SkyWeather } from "@/features/home/weather-conditions";
import { usePlayground } from "@/features/secrets/components/playground";

type Condition = SkyWeather["condition"];

const stars = [
  { size: 4, start: 0.1, x: 530, y: 84 },
  { size: 3, start: 0.7, x: 585, y: 28 },
  { size: 4, start: 0.4, x: 650, y: 96 },
  { size: 3, start: 0.9, x: 470, y: 150 },
  { size: 4, start: 0.2, x: 540, y: 210 },
  { size: 4, start: 0.6, x: 845, y: 40 },
  { size: 3, start: 0.3, x: 890, y: 130 },
  { size: 3, start: 0.8, x: 430, y: 36 },
  { size: 2, start: 0.5, x: 610, y: 160 },
  { size: 3, start: 0, x: 400, y: 250 },
  { size: 2, start: 0.35, x: 548, y: 112 },
  { size: 2, start: 0.75, x: 702, y: 44 },
  { size: 2, start: 0.15, x: 770, y: 22 },
  { size: 2, start: 0.55, x: 812, y: 104 },
  { size: 2, start: 0.95, x: 452, y: 296 },
  { size: 2, start: 0.25, x: 368, y: 20 },
  { size: 2, start: 0.65, x: 904, y: 62 },
  { size: 2, start: 0.45, x: 498, y: 262 },
] as const;

/** Pixel clouds, drawn from their own top left corner. */
const cloudArt = [
  {
    body: "M8 40h16V24h24V8h24V0h40v8h16v8h24v16h16v8h8v16H0V48h8z",
    shade: "M0 48h176v8H0z",
  },
  {
    body: "M0 40h8v-8h16V16h24V8h16V0h32v8h16v16h16v8h8v8h8v8H0z",
    shade: "M0 40h144v8H0z",
  },
  {
    body: "M0 32h16V16h16V8h24V0h24v8h24v8h16v16h8v8H0z",
    shade: "M0 32h128v8H0z",
  },
] as const;

/** Where each cloud starts and how far away it is. Distant ones are small and slow. */
const clouds = [
  { art: 1, opacity: 0.7, pace: 1.7, scale: 0.75, start: 0.7, y: 150 },
  { art: 0, opacity: 1, pace: 1, scale: 1.25, start: 0.86, y: 34 },
  { art: 2, opacity: 0.8, pace: 1.4, scale: 1, start: 0.47, y: 318 },
  { art: 2, opacity: 0.65, pace: 1.85, scale: 0.7, start: 0.3, y: 200 },
  { art: 1, opacity: 1, pace: 1.1, scale: 1.2, start: 0.18, y: 110 },
] as const;

const cloudCounts: Record<Condition, number> = {
  clear: 1,
  fog: 1,
  overcast: 5,
  "partly-cloudy": 5,
  rain: 4,
  snow: 4,
  storm: 5,
};

/** One 480 pixel wide repeat of the ragged underside of a full cloud cover. */
const deckArt =
  "M0 0h480v40h-32v16h-56V40h-40v24h-16v8h-72v-8h-16V48h-48v16h-64v-8h-24V32H64v16H0z";

const rainLayers = [
  {
    art: "M10 6h2v14h-2zM48 30h2v12h-2zM74 2h2v13h-2zM28 58h2v14h-2zM64 76h2v12h-2zM6 92h2v13h-2zM42 104h2v12h-2z",
    height: 120,
    id: "sky-rain-far",
    opacity: 0.6,
    pace: 0.85,
    width: 90,
  },
  {
    art: "M18 8h3v28h-3zM86 36h3v24h-3zM52 74h3v30h-3zM116 98h3v26h-3zM8 122h3v24h-3z",
    height: 160,
    id: "sky-rain-near",
    opacity: 1,
    pace: 0.55,
    width: 134,
  },
] as const;

const snowLayers = [
  {
    art: "M12 10h3v3h-3zM70 4h3v3h-3zM40 38h4v4h-4zM94 56h3v3h-3zM18 78h3v3h-3zM62 92h4v4h-4zM100 108h3v3h-3z",
    height: 120,
    id: "sky-snow-far",
    opacity: 0.7,
    pace: 11,
    width: 112,
  },
  {
    art: "M16 14h6v6h-6zM112 34h5v5h-5zM62 70h7v7h-7zM146 104h6v6h-6zM28 126h5v5h-5z",
    height: 160,
    id: "sky-snow-near",
    opacity: 1,
    pace: 8,
    width: 166,
  },
] as const;

const Cloud = ({
  art,
  opacity,
  pace,
  scale,
  start,
  y,
}: (typeof clouds)[number]) => {
  const { state, dispatch } = usePlayground();

  const [drag, setDrag] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);

  const width = [176, 144, 128][art];
  const height = [56, 48, 40][art];

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }

    setDrag({
      ...drag,
      dx: event.clientX - drag.x,
      dy: event.clientY - drag.y,
    });
  };

  const drop = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || !event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }

    const head = event.currentTarget
      .closest(".sky")
      ?.querySelector(".sky-head")
      ?.getBoundingClientRect();

    const { clientX: x, clientY: top } = event;
    const tapped = Math.hypot(x - drag.x, top - drag.y) < 5;

    const overHead = head !== undefined && x >= head.left && x <= head.right;

    if (tapped || (overHead && top >= head.top && top <= head.bottom)) {
      dispatch({ cloud: start });
    }

    setDrag(null);
  };

  return (
    <g
      className="sky-cloud"
      data-dragging={drag !== null}
      style={{
        "--pace": pace,
        "--start": start,
      }}
    >
      <g opacity={opacity} transform={`translate(0 ${y}) scale(${scale})`}>
        <foreignObject width={width} height={height}>
          <button
            className="cloud-grab"
            aria-label="Give Tito a cloud"
            type="button"
            disabled={state.cloud !== null}
            tabIndex={start === clouds[0].start ? 0 : -1}
            onPointerDown={(event) => {
              if (event.isPrimary && event.button === 0) {
                event.currentTarget.setPointerCapture(event.pointerId);
                setDrag({ x: event.clientX, y: event.clientY, dx: 0, dy: 0 });
              }
            }}
            onPointerMove={move}
            onPointerUp={drop}
            onLostPointerCapture={() => {
              setDrag(null);
            }}
            onClick={(event) => {
              if (event.detail === 0) {
                dispatch({ cloud: start });
              }
            }}
          >
            <svg
              aria-hidden="true"
              width={width}
              height={height}
              opacity={drag ? 0.25 : 1}
            >
              <path d={cloudArt[art].body} fill="var(--cloud)" />
              <path d={cloudArt[art].shade} fill="var(--cloud-shade)" />
            </svg>
          </button>
        </foreignObject>
        {drag &&
          createPortal(
            <svg
              className="carried-cloud"
              aria-hidden="true"
              width={width}
              height={height}
              style={{ "--x": drag.x + drag.dx, "--y": drag.y + drag.dy }}
            >
              <path d={cloudArt[art].body} fill="var(--glint)" />
              <path d={cloudArt[art].shade} fill="var(--cloud-shadow)" />
            </svg>,
            document.body
          )}
      </g>
    </g>
  );
};

/** Draws a grey sky: a distant sheet of cloud with a nearer one sliding over it.
 * @returns The cloud cover.
 */
const CloudCover = () => (
  <>
    <pattern
      height="96"
      id="sky-deck"
      patternUnits="userSpaceOnUse"
      width="480"
    >
      <path d={deckArt} fill="var(--cloud-shade)" transform="translate(0 8)" />
      <path d={deckArt} fill="var(--cloud)" />
    </pattern>
    <g opacity="0.55" transform="translate(-200 0) scale(1.4)">
      <rect
        className="sky-deck"
        fill="url(#sky-deck)"
        height="96"
        style={{ "--pace": 1.1 }}
        width="1440"
      />
    </g>
    <rect
      className="sky-deck"
      fill="url(#sky-deck)"
      height="96"
      style={{ "--pace": 0.55 }}
      width="1440"
    />
  </>
);

const Falling = ({
  art,
  fill,
  height,
  id,
  opacity,
  pace,
  width,
}: (typeof rainLayers | typeof snowLayers)[number] & {
  readonly fill: string;
}) => (
  <>
    <pattern
      height={height}
      id={id}
      patternUnits="userSpaceOnUse"
      width={width}
    >
      <path d={art} fill={fill} />
    </pattern>
    <rect
      className="sky-fall"
      fill={`url(#${id})`}
      height={460 + height}
      opacity={opacity}
      style={{ "--fall": `${height}px`, "--pace": pace }}
      width="1360"
      x="-360"
      y={-height}
    />
  </>
);

const Rain = () => (
  <g className="sky-wind">
    {rainLayers.map((layer) => (
      <Falling {...layer} fill="var(--rain)" key={layer.id} />
    ))}
  </g>
);

const Snow = () => (
  <g className="sky-wind">
    {snowLayers.map((layer) => (
      <g className="sky-sway" key={layer.id}>
        <Falling {...layer} fill="var(--snow)" />
      </g>
    ))}
  </g>
);

/** Patches of fog, far to near: centre, then half the width and height. */
const fogLayers = [
  [
    [120, 120, 300, 70],
    [640, 90, 340, 60],
  ],
  [
    [380, 230, 320, 80],
    [860, 250, 280, 90],
  ],
  [
    [80, 390, 340, 110],
    [620, 400, 380, 120],
  ],
] as const;

const Fog = () => (
  <>
    <radialGradient id="sky-fog">
      <stop offset="0" stopColor="var(--cloud)" stopOpacity="0.85" />
      <stop offset="1" stopColor="var(--cloud)" stopOpacity="0" />
    </radialGradient>
    <rect fill="var(--cloud)" height="460" opacity="0.25" width="920" />
    <g>
      {fogLayers.map((patches) => (
        <g className="sky-sway" key={patches[0][1]}>
          {patches.map(([x, y, width, height]) => (
            <ellipse
              cx={x}
              cy={y}
              fill="url(#sky-fog)"
              key={x}
              rx={width}
              ry={height}
            />
          ))}
        </g>
      ))}
    </g>
  </>
);

/** A flash of lightning, placed apart from the scenery so narrow cards don't crop it.
 * @returns The decorative bolt.
 */
export const Lightning = () => (
  <svg aria-hidden="true" className="sky-bolt" viewBox="470 96 60 144">
    <path d="M500 96h26l-14 34h18l-22 36h14l-48 74 14-50h-16l12-34h-14z" />
  </svg>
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
  const { state } = usePlayground();

  return (
    <svg
      className="sky-scenery"
      aria-label="Clouds"
      preserveAspectRatio="xMaxYMin slice"
      viewBox="0 0 920 460"
    >
      {isOpenSky &&
        isNight &&
        stars.map(({ size, start, x, y }) => (
          <rect
            className="sky-star"
            fill="var(--sky-ink)"
            height={size}
            key={start}
            style={{ "--start": start }}
            width={size}
            x={x}
            y={y}
          />
        ))}
      {clouds
        .slice(0, cloudCounts[condition])
        .map((cloud) =>
          cloud.start === state.cloud ? null : (
            <Cloud {...cloud} key={cloud.start} />
          )
        )}
      {!isOpenSky && condition !== "fog" && <CloudCover />}
      {condition === "fog" && <Fog />}
      {(condition === "rain" || condition === "storm") && <Rain />}
      {condition === "snow" && <Snow />}
    </svg>
  );
};
