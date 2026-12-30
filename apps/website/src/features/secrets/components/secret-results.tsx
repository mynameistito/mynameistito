import { Effect } from "effect";
import { useEffect, useState } from "react";

import { nzSkyAt } from "@/features/home/nz-sky";
import { usePlayground } from "@/features/secrets/components/playground";
import { useVisitorCounts } from "@/features/visitors/components/tracker";
import { getWeather } from "@/server/functions/weather";

const Volume = () => {
  const [volume, setVolume] = useState(100);

  return (
    <div className="grid gap-3 p-4">
      <div className="flex h-36 items-center justify-center overflow-hidden rounded-control bg-page">
        <img
          alt="Tito"
          className="volume-tito size-20"
          src="/assets/avatar-cutout.webp"
          style={{ "--volume": volume / 100 }}
        />
      </div>
      <label className="flex items-center gap-4 text-small tabular-nums">
        Volume
        <input
          className="min-w-0 flex-1 accent-accent"
          max="600"
          min="0"
          type="range"
          value={volume}
          onChange={(event) => {
            setVolume(event.currentTarget.valueAsNumber);
          }}
        />
        {volume}%
      </label>
      {volume === 600 && (
        <output className="text-center text-small">
          That’s how loud it goes.
        </output>
      )}
    </div>
  );
};

const bills = [
  "Compute",
  "Storage",
  "DNS",
  "Load balancing",
  "CDN",
  "Logging",
  "Metrics",
  "Backups",
  "Firewall",
  "Bandwidth",
  "Functions",
  "Queues",
  "Database",
  "Email",
  "Analytics",
  "Support",
  "Billing",
];

const Invoices = () => (
  <div className="palette-list">
    <div className="mx-auto grid max-w-80 py-4 font-mono text-xs">
      {bills.map((bill, index) => (
        <div
          key={bill}
          style={{ "--delay": `${index * 50}ms` }}
          className="invoice"
        >
          <span>
            #{String(index + 1).padStart(2, "0")} · {bill}
          </span>
          <span>Due</span>
        </div>
      ))}
      <a
        className="link-accent mt-4"
        href="https://github.com/mynameistito/justfuckingusecloudflare"
        rel="noreferrer"
        target="_blank"
      >
        Total → Just fucking use Cloudflare.
      </a>
    </div>
  </div>
);

const Status = () => {
  const counts = useVisitorCounts();
  const [time, setTime] = useState(() => nzSkyAt(Date.now()).time);
  const { state } = usePlayground();
  const [weather, setWeather] = useState("Reading…");
  useEffect(() => {
    const controller = new AbortController();

    const tick = setInterval(() => {
      setTime(nzSkyAt(Date.now()).time);
    }, 15_000);

    const load = Effect.tryPromise(
      async (signal) => await getWeather({ signal })
    ).pipe(
      Effect.match({
        onFailure: () => "Unavailable",
        onSuccess: (reading) =>
          reading
            ? `${reading.condition} · ${Math.round(reading.temperature)}°C`
            : "Unavailable",
      }),
      Effect.tap((value) =>
        Effect.sync(() => {
          setWeather(value);
        })
      )
    );

    void Effect.runPromiseExit(load, { signal: controller.signal });

    return () => {
      clearInterval(tick);
      controller.abort();
    };
  }, []);

  return (
    <div className="grid gap-1 p-4 font-mono text-sm">
      <strong className="text-accent">mynameistito.com</strong>
      <span>map · {state.flipped ? "nz_antipodes" : "de_hamilton"}</span>
      <span>
        players ·{" "}
        {counts
          ? `${counts.live} online · ${counts.total} all time`
          : "unknown"}
        {state.bot && " + [BOT] Tito"}
      </span>
      <span>
        NZ · {time} · {weather}
      </span>
      <span>mode · procrastination</span>
      {!state.unlocked && <span className="text-muted">sv_cheats 0</span>}
    </div>
  );
};

/** Extra results only for exact queries. Regular matching items remain available.
 * @param query - Normalised search text.
 * @returns A hidden search result when matched.
 */
export const secretResult = (query: string) => {
  switch (query) {
    case "600%": {
      return <Volume />;
    }

    case "aws":
    case "vercel": {
      return <Invoices />;
    }

    case "status":
    case "/status": {
      return <Status />;
    }

    default: {
      return null;
    }
  }
};
