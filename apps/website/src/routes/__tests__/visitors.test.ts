import { describe, expect, it } from "vitest";

import { navigationItems } from "@/components/site-navigation";
import { Route } from "@/routes/api.visitors";

const postPath = async (path: string) => {
  const handlers = Route.options.server?.handlers;

  if (!handlers || !("POST" in handlers) || !handlers.POST) {
    throw new Error("The visitor route must expose a POST handler.");
  }

  const response = await handlers.POST({
    // eslint-disable-next-line sonarjs/no-undefined-assignment -- The route context type is exactly undefined.
    context: undefined,
    next: () => {
      throw new Error("The visitor handler must not continue to next().");
    },
    params: {},
    pathname: "/api/visitors",
    request: new Request("https://example.com/api/visitors", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://example.com",
      },
      body: JSON.stringify({ path, turnstileToken: "" }),
    }),
  });

  if (!(response instanceof Response)) {
    throw new TypeError("The visitor handler must return a Response.");
  }

  return response;
};

const countedPaths = [
  "/",
  "/projects/site-palette",
  ...navigationItems.map((item) => item.to).filter((to) => to !== "/blog"),
];

describe("visitor route validation", () => {
  it.each(countedPaths)(
    "accepts %s while still requiring verification",
    async (path) => {
      const response = await postPath(path);

      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toStrictEqual({
        error: "Forbidden.",
      });
    }
  );

  it.each([
    "/unknown",
    "/ai/nested",
    "/uses/nested",
    "uses",
    "/projects/invalid_slug",
    "/blog",
    "/blog/first-blog-post",
  ])("rejects the unsupported path %s before verification", async (path) => {
    const response = await postPath(path);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toStrictEqual({
      error: "Invalid route.",
    });
  });
});
