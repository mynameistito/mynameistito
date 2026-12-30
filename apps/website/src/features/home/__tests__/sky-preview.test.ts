import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { renderWithRouter } from "@/__tests__/render-with-router";
import { arePreviewToolsEnabled, createAppEnv } from "@/env";
import { SkyScene } from "@/features/home/components/sky-stage";
import { parseSkyPreview, skyForPreview } from "@/features/home/sky-preview";

const renderPreview = async (search: Parameters<typeof parseSkyPreview>[0]) =>
  await renderWithRouter(
    createElement(SkyScene, skyForPreview(parseSkyPreview(search))),
    ["/contact", "/projects"]
  );

describe("the sky test page", () => {
  it("stays locked unless the deployment enables it", () => {
    expect(arePreviewToolsEnabled(createAppEnv({}))).toBeFalsy();

    expect(
      arePreviewToolsEnabled(createAppEnv({ PREVIEW_TOOLS: "disabled" }))
    ).toBeFalsy();

    expect(
      arePreviewToolsEnabled(createAppEnv({ PREVIEW_TOOLS: "enabled" }))
    ).toBeTruthy();
  });

  it("replaces unknown choices from the URL", () => {
    expect(
      parseSkyPreview({ time: "night", weather: "frogs", wind: 3 })
    ).toStrictEqual({ time: "night", weather: "clear", wind: "breezy" });
  });

  it("draws the chosen sky", async () => {
    const snow = await renderPreview({ time: "night", weather: "snow" });
    const none = await renderPreview({ weather: "none" });

    expect(snow).toContain('data-phase="night" data-weather="snow"');
    expect(snow).toContain("0° and snowing");
    expect(none).not.toContain("Open-Meteo");
  });
});
