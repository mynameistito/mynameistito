import {
  createRequestHandler,
  defaultRenderHandler,
} from "@tanstack/react-router/ssr/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getRouter } from "@/router";

describe("router factory", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses memory history when a Worker has window but no document", () => {
    vi.stubGlobal("window", { history: {} });

    expect(() => getRouter()).not.toThrow();
  });

  it("server-renders the uses page", async () => {
    const respond = createRequestHandler({
      createRouter: getRouter,
      request: new Request("https://mynameistito.com/uses"),
    });

    const response = await respond(defaultRenderHandler);

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toContain("AMD Ryzen 7 7700");
  });

  it("answers a locked sky test page with a 404 instead of a redirect", async () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_PREVIEW_TOOLS", "");

    const respond = createRequestHandler({
      createRouter: getRouter,
      request: new Request("https://mynameistito.com/sky"),
    });

    const response = await respond(defaultRenderHandler);

    expect(response.status).toBe(404);
  });
});
