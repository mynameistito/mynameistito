import { useState } from "react";

const cross = [
  [40, 8],
  [12, 32],
  [66, 44],
  [30, 77],
  [46, 51],
] as const;

/** Reveal Crux and launch a meteor from the chosen star.
 * @param props - Whether the moon is crossing the sun.
 * @returns The interactive part of an open sky.
 */
export const Constellation = ({
  night,
  eclipse,
  onToggle,
}: {
  readonly night: boolean;
  readonly eclipse: boolean;
  readonly onToggle: () => void;
}) => {
  const [meteor, setMeteor] = useState<{
    x: number;
    y: number;
    id: number;
  } | null>(null);

  return (
    <div className="sky-orbit">
      <button
        aria-label={night ? "Return to daylight" : "Eclipse the sun"}
        className="sky-disc"
        onClick={onToggle}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 64 64">
          <path
            fill="var(--sun)"
            d={
              night && !eclipse
                ? "M20 8h32v8H36v8h-8v24h8v8h16v8H20v-8h-8v-8H4V24h8v-8h8z"
                : "M12 4h40v8h8v40h-8v8H12v-8H4V12h8z"
            }
          />
          {eclipse && (
            <path
              className="eclipse"
              fill="var(--ink)"
              d="M14 6h36v8h8v36h-8v8H14v-8H6V14h8z"
            />
          )}
        </svg>
      </button>
      {night && (
        <div className="crux">
          {meteor && (
            <svg
              aria-hidden="true"
              className="absolute inset-0 size-full"
              viewBox="0 0 80 86"
            >
              <path
                d="M40 8L30 77M12 32L66 44"
                fill="none"
                stroke="currentColor"
                strokeOpacity=".65"
                strokeDasharray="3 2"
              />
            </svg>
          )}
          {cross.map(([x, y], index) => (
            <button
              key={x}
              aria-label={`Shooting star ${index + 1}`}
              className="crux-star"
              style={{ "--x": x, "--y": y }}
              type="button"
              onClick={() => {
                setMeteor((prev) => ({ x, y, id: (prev?.id ?? 0) + 1 }));
              }}
            />
          ))}
          {meteor && (
            <>
              <output className="absolute top-full text-xs whitespace-nowrap">
                Southern Cross
              </output>
              <span
                aria-hidden="true"
                className="meteor"
                key={meteor.id}
                style={{ "--x": meteor.x, "--y": meteor.y }}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
};
