// @vitest-environment happy-dom

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { runWithStartContext } from "@tanstack/start-storage-context";
import { env } from "cloudflare:workers";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Project } from "@/features/projects/project";
import { getRouter } from "@/router";

vi.hoisted(() => {
  vi.stubEnv("DEV", false);
});

// Without Start's build plugin, the extracted handler is the local server function.
const client = async <Input, Output>({
  extractedFn,
  data,
}: {
  extractedFn: (input: { data: Input }) => Promise<Output>;
  data: Input;
}) => ({ result: await extractedFn({ data }) });

const offline = async (): Promise<never> =>
  await Promise.reject(new TypeError("Server unavailable"));

const renderPage = async (
  path: string,
  run: () => Promise<void>,
  transport = client
) => {
  const router = getRouter();
  router.routeTree.update({ head: () => ({}) });
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) });
  const root = createRoot(document);

  await runWithStartContext(
    {
      getRouter: () => router,
      request: new Request(`http://localhost${path}`),
      startOptions: {
        functionMiddleware: [{ options: { client: transport } }],
      },
      contextAfterGlobalMiddlewares: {},
      handlerType: "router",
    },
    async () => {
      try {
        await router.load();
        flushSync(() => {
          root.render(createElement(RouterProvider, { router }));
        });
        await vi.waitFor(() => {
          expect(document.querySelector("main")).not.toBeNull();
        });
        await run();
      } finally {
        root.unmount();
      }
    }
  );
};

const enableVerification = () => {
  Object.assign(env, { TURNSTILE_SITEKEY: "test-key" });
  const actions: string[] = [];
  let complete: (() => void) | undefined;
  window.turnstile = {
    render: (_, options) => {
      if (options.action !== "visitor") {
        actions.push(options.action);
      }

      complete = () => {
        options.callback(`token-${actions.length}`);
      };

      return "widget";
    },
    execute: () => complete?.(),
    remove: vi.fn<(id: string) => void>(),
  };

  return actions;
};

const find = <T extends HTMLElement>(
  selector: string,
  type: new () => T
): T => {
  const element = document.querySelector(selector);

  if (!(element instanceof type)) {
    throw new TypeError(`Missing ${selector}`);
  }

  return element;
};

// Simulate a browser edit without updating React's value tracker.
const typeInto = (
  control: HTMLInputElement | HTMLTextAreaElement,
  value: string
) => {
  Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(control),
    "value"
  )?.set?.call(control, value);
  control.dispatchEvent(new Event("input", { bubbles: true }));
};

const submitBlankMessage = () => {
  const message = find("textarea", HTMLTextAreaElement);
  const draft = message.value;
  message.value = "";
  find("form", HTMLFormElement).requestSubmit();
  message.value = draft;
};

describe("website routes", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(null, { status: 503 }))
    );
  });

  afterEach(() => {
    Reflect.deleteProperty(env, "TURNSTILE_SITEKEY");
    Reflect.deleteProperty(env, "VISITOR_COUNTER");
    Reflect.deleteProperty(window, "turnstile");
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("focuses the first invalid field without starting verification", async () => {
    const actions = enableVerification();

    await renderPage("/contact", async () => {
      find("form", HTMLFormElement).requestSubmit();
      await vi.waitFor(() => {
        expect(document.body.textContent).toContain("Enter your name.");
      });

      const name = find("input[name=name]", HTMLInputElement);

      expect(document.activeElement).toBe(name);

      // Simulate a browser edit without updating React's value tracker.
      const value = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      );

      value?.set?.call(name, "Tito");
      name.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitFor(() => {
        expect(document.body.textContent).not.toContain("Enter your name.");
      });

      expect(actions).toStrictEqual([]);
    });
  });

  it("preserves a failed draft and clears it only after a verified retry", async () => {
    const actions = enableVerification();

    const send = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    vi.stubGlobal("fetch", async (url: RequestInfo | URL, init?: RequestInit) =>
      url === "/api/contact"
        ? await send(url, init)
        : new Response(null, { status: 503 })
    );
    await renderPage("/contact", async () => {
      const form = find("form", HTMLFormElement);
      const message = find("textarea", HTMLTextAreaElement);
      find("input[name=name]", HTMLInputElement).value = "Tito";
      find("input[name=email]", HTMLInputElement).value = "tito@example.com";
      message.value = "Test message";
      form.requestSubmit();
      await vi.waitFor(() => {
        expect(document.body.textContent).toContain("Try again");
      });

      expect(message.value).toBe("Test message");

      form.requestSubmit();
      await vi.waitFor(() => {
        expect(document.body.textContent).toContain("Message sent");
      });

      expect(actions).toStrictEqual(["contact", "contact"]);
      expect(message.value).toBe("");
      expect(send.mock.calls[1]?.[1]?.body).toContain("token-2");
    });
  });

  it.each(["textarea", "input[name=email]", "input[name=name]"])(
    "keeps an edit to %s made while the message is sending",
    async (selector) => {
      const actions = enableVerification();
      const pending = Promise.withResolvers<Response>();

      const send = vi
        .fn<typeof fetch>()
        .mockReturnValueOnce(pending.promise)
        .mockResolvedValueOnce(new Response(null, { status: 204 }));

      vi.stubGlobal(
        "fetch",
        async (url: RequestInfo | URL, init?: RequestInit) =>
          url === "/api/contact"
            ? await send(url, init)
            : new Response(null, { status: 503 })
      );
      await renderPage("/contact", async () => {
        const form = find("form", HTMLFormElement);
        const button = find("button[type=submit]", HTMLButtonElement);
        const message = find("textarea", HTMLTextAreaElement);
        const name = find("input[name=name]", HTMLInputElement);
        const email = find("input[name=email]", HTMLInputElement);

        const edited =
          selector === "textarea" ? message : find(selector, HTMLInputElement);

        name.value = "Tito";
        email.value = "tito@example.com";
        message.value = "Draft A";

        const original = edited.value;
        const revised = `b.${original}`;
        const latest = `c.${revised}`;

        form.requestSubmit();
        await vi.waitFor(() => {
          expect(send).toHaveBeenCalledOnce();
        });

        typeInto(edited, revised);
        form.requestSubmit();

        expect([form.getAttribute("aria-busy"), actions]).toStrictEqual([
          "true",
          ["contact"],
        ]);

        pending.resolve(new Response(null, { status: 204 }));
        await vi.waitFor(() => {
          expect([
            button.textContent,
            button.disabled,
            edited.value,
            form.querySelector('[role="status"]')?.textContent,
          ]).toStrictEqual([
            "Send message",
            false,
            revised,
            "Your earlier message was sent. Your latest edits haven't been sent.",
          ]);
        });

        flushSync(() => {
          typeInto(edited, latest);
        });

        const kept = [
          form.querySelector('[role="status"]')?.textContent,
          button.disabled,
        ];

        flushSync(submitBlankMessage);
        const dismissed = form.querySelector('[role="status"]')?.textContent;
        form.requestSubmit();
        await vi.waitFor(() => {
          expect([
            kept,
            dismissed,
            button.textContent,
            edited.value,
            actions,
          ]).toStrictEqual([
            [
              "Your earlier message was sent. Your latest edits haven't been sent.",
              false,
            ],
            "Messages go straight to my inbox.",
            "Message sent",
            "",
            ["contact", "contact"],
          ]);
        });

        const bodies = await Promise.all(
          send.mock.calls.map(
            async ([, init]) => await new Response(init?.body).text()
          )
        );

        expect(bodies).toStrictEqual([
          expect.stringContaining(`"${edited.name}":"${original}"`),
          expect.stringContaining(`"${edited.name}":"${latest}"`),
        ]);
      });
    }
  );

  it("loads blog counts without recording a view until a post is opened", async () => {
    const actions = enableVerification();

    Object.assign(env, {
      VISITOR_COUNTER: {
        getByName: () => ({
          getPostViews: async () => await Promise.resolve(4),
        }),
      },
    });
    await renderPage("/blog", async () => {
      expect(document.body.textContent).toContain("4 views");
      expect(actions).toStrictEqual([]);

      find('main a[href="/blog/first-blog-post"]', HTMLAnchorElement).click();
      await vi.waitFor(() => {
        expect(actions).toStrictEqual(["blog-view"]);
      });

      expect(find("article h1", HTMLHeadingElement).textContent).toBe(
        "First blog post"
      );
    });
  });

  it("shows an unavailable message when the package request fails", async () => {
    await renderPage(
      "/packages",
      async () => {
        await vi.waitFor(() => {
          expect(document.body.textContent).toContain(
            "Package information is temporarily unavailable."
          );
        });
      },
      offline
    );
  });

  it("refreshes Hamilton weather when returning to the page after 15 minutes", async () => {
    const start = Date.parse("2026-12-30T07:56:00Z");
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    const forecast = vi.fn<() => Promise<Response>>();

    for (const temperature of [22, 19]) {
      forecast.mockResolvedValueOnce(
        Response.json({
          current: {
            temperature_2m: temperature,
            weather_code: 0,
            wind_speed_10m: 5,
          },
        })
      );
    }

    vi.stubGlobal("fetch", async (url: RequestInfo | URL) =>
      new URL(url instanceof Request ? url.url : url, "http://localhost")
        .hostname === "api.open-meteo.com"
        ? await forecast()
        : new Response(null, { status: 503 })
    );

    await renderPage("/", async () => {
      expect(document.body.textContent).toContain("22° and clear");

      vi.setSystemTime(start + 14 * 60_000);
      document.dispatchEvent(new Event("visibilitychange"));

      expect(forecast).toHaveBeenCalledOnce();

      vi.setSystemTime(start + 15 * 60_000);
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.waitFor(() => {
        expect(document.body.textContent).toContain("19° and clear");
      });

      expect(forecast).toHaveBeenCalledTimes(2);
    });
  });

  it("renders the home page when server functions are offline", async () => {
    await renderPage(
      "/",
      async () => {
        await vi.waitFor(() => {
          expect(
            document.querySelector('main section[aria-label="Introduction"]')
          ).not.toBeNull();
        });

        expect(
          document.querySelector('main a[href="/contact"]')
        ).not.toBeNull();
        expect(
          document.querySelector('[aria-labelledby="projects-title"]')
        ).toBeNull();
      },
      offline
    );
  });

  it("features pinned projects on the home page", async () => {
    // Only the project list is an array among the home page's server functions.
    const withProject: typeof client = async (options) => {
      const response = await client(options);

      if (Array.isArray(response.result)) {
        response.result.push({
          name: "pinned-project",
          description: "A pinned project.",
          languages: ["TypeScript"],
          image: "/assets/avatar-cutout.webp",
          archived: false,
          featured: true,
          source: "https://github.com/example/pinned-project",
        } satisfies Project);
      }

      return response;
    };

    await renderPage(
      "/",
      async () => {
        await vi.waitFor(() => {
          expect(
            find('[aria-labelledby="projects-title"]', HTMLElement).textContent
          ).toContain("pinned-project");
        });
      },
      withProject
    );
  });

  it("keeps posts searchable when server functions are offline", async () => {
    await renderPage(
      "/packages",
      async () => {
        find('button[aria-label="Search the site"]', HTMLButtonElement).click();
        await vi.waitFor(() => {
          expect(document.body.textContent).toContain("First blog post");
        });
      },
      offline
    );
  });
});
