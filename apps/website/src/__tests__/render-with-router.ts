import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/** Renders content that contains router links to static markup.
 * @param children - The content under test.
 * @param paths - Route paths its links point to.
 * @returns The server-rendered HTML.
 */
export const renderWithRouter = async (
  children: ReactNode,
  paths: readonly string[]
) => {
  const root = createRootRoute();

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: root.addChildren(
      paths.map((path) => createRoute({ getParentRoute: () => root, path }))
    ),
  });

  await router.load();

  const providerProps = { children, router };

  return renderToStaticMarkup(
    createElement(RouterContextProvider, providerProps)
  );
};
