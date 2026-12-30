import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { SkyScene } from "@/features/home/components/sky-stage";
import { Headphones } from "@/features/secrets/components/headphones";
import { secretResult } from "@/features/secrets/components/secret-results";
import {
  initialPlayground,
  play,
  resolveSky,
} from "@/features/secrets/playground";

const day = { phase: "day", time: "1:10 pm" } as const;
const unlocked = play(initialPlayground, "sv_cheats 1");

describe("hidden console", () => {
  it("locks commands until the code is entered and restores the live site on disconnect", () => {
    expect(play(initialPlayground, "noclip")).toStrictEqual(initialPlayground);
    const escaped = play(unlocked, "noclip");
    const flipped = play(escaped, "map nz_antipodes");
    const fast = play(flipped, "host_timescale 5");
    const floating = play(fast, "sv_gravity 0");
    expect(floating).toMatchObject({
      escaped: true,
      flipped: true,
      fast: true,
      floating: true,
    });
    expect(play(floating, "disconnect")).toStrictEqual(initialPlayground);
  });

  it("reaches the aurora after a night storm only", () => {
    const storm = play(unlocked, "weather storm");
    expect(resolveSky(storm, day, null).nextWeather).toBe("clear");
    const midnight = play(storm, "time midnight");
    const { nextWeather } = resolveSky(midnight, day, null);
    const aurora = play(midnight, { weather: nextWeather });
    expect(resolveSky(aurora, day, null)).toMatchObject({
      phase: "night",
      aurora: true,
      condition: "clear",
      simulated: true,
    });
    expect(
      resolveSky(play(aurora, { phase: "day" }), day, null).aurora
    ).toBeFalsy();
  });

  it("releases the bot when a visitor joins and keeps it gone after they leave", () => {
    const solo = play(initialPlayground, "bot");
    expect(play(solo, { live: 1 }).bot).toBeTruthy();
    const multiplayer = play(solo, { live: 2 });
    expect(multiplayer.bot).toBeFalsy();
    expect(play(multiplayer, { live: 1 }).bot).toBeFalsy();
  });

  it("leaves the bot, cloud and console alone when restoring the real sky", () => {
    const companions = play(play(unlocked, "bot"), { cloud: 0.7 });
    const eclipse = play(companions, "eclipse");
    expect(resolveSky(eclipse, day, null).phase).toBe("night");
    expect(play(eclipse, "reset sky")).toStrictEqual(companions);
    expect(play(companions, "disconnect")).toStrictEqual(initialPlayground);
  });
});

describe("discoveries", () => {
  it("keeps the real sky and weather available before interaction", async () => {
    const html = await renderWithRouter(
      createElement(SkyScene, {
        sky: day,
        weather: { condition: "clear", temperature: 18, windSpeed: 10 },
      }),
      ["/projects", "/contact"]
    );

    expect(html).toContain("Eclipse the sun");
    expect(html).toContain("18° and clear");
    expect(html).not.toContain("Preview · Reset");
    expect(html).toContain("Give Tito a cloud");
    expect(html).toContain("Tap Tito");
  });

  it("offers a socket without fetching a track on initial render", () => {
    expect(renderToStaticMarkup(createElement(Headphones))).toContain(
      "Plug in headphones"
    );
  });

  it("keeps partial search ordinary and renders the two invoice triggers and volume slider", () => {
    expect(secretResult("aw")).toBeNull();

    for (const query of ["aws", "vercel"]) {
      const markup = renderToStaticMarkup(secretResult(query));
      expect(markup.match(/class="invoice"/gu)).toHaveLength(17);
      expect(markup).toContain("Just fucking use Cloudflare.");
    }

    expect(renderToStaticMarkup(secretResult("600%"))).toContain('max="600"');
  });
});
