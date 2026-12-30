import { Link } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";

import { nzSkyAt } from "@/features/home/nz-sky";

const minuteMs = 60_000;
const currentMinute = () => Math.floor(Date.now() / minuteMs);

const subscribeToMinutes = (onChange: () => void) => {
  // Checked often enough that the clock never trails by more than a second.
  const timer = setInterval(onChange, 1000);

  return () => {
    clearInterval(timer);
  };
};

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

const SkyScenery = ({ isNight }: { readonly isNight: boolean }) => (
  <svg
    aria-hidden="true"
    className="sky-scenery"
    preserveAspectRatio="xMaxYMin slice"
    viewBox="0 0 920 460"
  >
    {isNight &&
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
    <g fill="var(--cloud)">
      <path d="M540 84h40V60h72v24h56v32H540z" />
      <path d="M800 52h32V32h64v20h48v28H800z" />
      <path d="M392 330h36v-22h60v22h44v30H392z" />
    </g>
    <g fill="var(--cloud-shade)">
      <path d="M540 106h168v10H540z" />
      <path d="M800 72h144v8H800z" />
      <path d="M392 351h140v9H392z" />
    </g>
  </svg>
);

/** Renders the home page opening: Tito under New Zealand's current sky.
 * @param renderedAt - When the server rendered the page, in milliseconds.
 * @returns The introduction and local time.
 */
export const SkyStage = ({ renderedAt }: { readonly renderedAt: number }) => {
  const minute = useSyncExternalStore(subscribeToMinutes, currentMinute, () =>
    Math.floor(renderedAt / minuteMs)
  );

  const { phase, time } = nzSkyAt(minute * minuteMs);

  return (
    <section aria-label="Introduction" className="grid gap-3">
      <div className="sky rounded-3xl md:min-h-115" data-phase={phase}>
        <SkyScenery isNight={phase === "night"} />
        <div className="grid justify-items-start gap-4 p-6 md:max-w-107 md:p-10">
          <h1 className="m-0 text-hero font-semibold text-balance">
            I like messing with things and seeing where they go.
          </h1>
          <p className="m-0 text-name">
            I&apos;m a developer from New Zealand. I build tools, services, and
            experiments around whatever has my attention.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link className="button sky-button" to="/projects">
              See projects
            </Link>
            <Link className="button sky-button-quiet" to="/contact">
              Hit me up
            </Link>
          </div>
        </div>
        <img
          alt=""
          className="sky-avatar"
          fetchPriority="high"
          height="1194"
          src="/assets/avatar-cutout.webp"
          width="1200"
        />
      </div>
      <p className="m-0 text-small text-muted">
        It&apos;s <time>{time}</time> in New Zealand right now.
      </p>
    </section>
  );
};
