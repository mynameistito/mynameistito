import { Effect, Schema, Predicate } from "effect";
import { useEffect, useState } from "react";

const Track = Schema.Struct({
  title: Schema.String,
  artists: Schema.Array(Schema.String),
  spotifyUrl: Schema.String.check(
    Schema.isStartingWith("https://open.spotify.com/")
  ),
});

const listen = Effect.gen(function* listen() {
  const response = yield* Effect.tryPromise(
    async (signal) => await fetch("/api/spotify/now-playing", { signal })
  );

  if (!response.ok) {
    return "No signal.";
  }

  const data = yield* Effect.tryPromise(async () => await response.json());

  if (data === null) {
    return "Just thoughts.";
  }

  return yield* Schema.decodeUnknownEffect(Track)(data);
}).pipe(
  Effect.timeout("8 seconds"),
  Effect.catch(() => Effect.succeed("No signal."))
);

const TrackLabel = () => {
  const [track, setTrack] = useState<string | typeof Track.Type>("Tuning in…");
  useEffect(() => {
    const controller = new AbortController();
    void Effect.runPromiseExit(
      listen.pipe(
        Effect.tap((result) =>
          Effect.sync(() => {
            setTrack(result);
          })
        )
      ),
      { signal: controller.signal }
    );

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <output className="track-label mt-3 block text-small text-balance">
      {Predicate.isString(track) ? (
        track
      ) : (
        <a
          className="link-accent"
          href={track.spotifyUrl}
          target="_blank"
          rel="noreferrer"
        >
          {track.title} · {track.artists.join(", ")}
        </a>
      )}
    </output>
  );
};

/** The square socket in the portrait doubles as a headphone jack.
 * @returns A plug and an on-demand playback label.
 */
export const Headphones = () => {
  const [plugged, setPlugged] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Plug in headphones"
        aria-pressed={plugged}
        className="headphone-port"
        onClick={() => {
          setPlugged(!plugged);
        }}
      />
      {plugged && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
          viewBox="0 0 100 100"
        >
          <path
            d="M80 38h6v6h2v33h-4v6H72v17"
            stroke="var(--ink)"
            strokeWidth="3"
            fill="none"
          />
          <path d="M78 36h8v4h-8z" fill="var(--gold)" />
          <path d="M83 34h6v8h-6z" fill="var(--ink)" />
          <path d="M84 34h2v8h-2z" fill="var(--socket)" />
        </svg>
      )}
      {plugged && <TrackLabel />}
    </>
  );
};
