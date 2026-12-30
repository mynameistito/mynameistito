import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { SkyPreviewPage } from "@/features/home/components/sky-preview-page";
import {
  isSkyPreviewEnabled,
  parseSkyPreview,
} from "@/features/home/sky-preview";
import type { SkyPreview } from "@/features/home/sky-preview";

const renderPreview = async (search: Parameters<typeof parseSkyPreview>[0]) =>
  await renderWithRouter(
    createElement(SkyPreviewPage, {
      onChange: vi.fn<(preview: SkyPreview) => void>(),
      preview: parseSkyPreview(search),
    }),
    ["/contact", "/projects"]
  );

describe("the sky test page", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stays locked unless the build enables it", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_PREVIEW_TOOLS", "");

    expect(isSkyPreviewEnabled()).toBe(false);

    vi.stubEnv("VITE_PREVIEW_TOOLS", "enabled");

    expect(isSkyPreviewEnabled()).toBe(true);
  });

  it("replaces unknown choices from the URL", () => {
    expect(
      parseSkyPreview({ time: "night", weather: "frogs", wind: 3 })
    ).toStrictEqual({ time: "night", weather: "clear", wind: "breezy" });
  });

  it("keeps the moon and stars hidden behind fog at dusk", async () => {
    const html = await renderPreview({ time: "dusk", weather: "fog" });

    expect(html).toContain("15° and foggy");
    expect(html).toContain('id="sky-fog"');
    expect(html).not.toContain('class="sky-moon"');
    expect(html).not.toContain('class="sky-star"');
  });

  it("draws the chosen sky", async () => {
    const snow = await renderPreview({ time: "night", weather: "snow" });
    const none = await renderPreview({ weather: "none" });

    expect(snow).toContain('data-phase="night" data-weather="snow"');
    expect(snow).toContain("0° and snowing");
    expect(none).not.toContain("Open-Meteo");
  });
});
