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
