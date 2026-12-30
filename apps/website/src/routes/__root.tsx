import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router";

import { NotFoundPage } from "@/components/not-found-page";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { socialMeta } from "@/features/social/meta";
import { VisitorTracker } from "@/features/visitors/components/tracker";

import appCss from "@/styles.css?url";

if (import.meta.env.DEV && typeof window !== "undefined") {
  try {
    await import("react-grab");
  } catch (error) {
    console.error("Unable to load the React Grab development helper.", error);
  }
}

const RootDocument = ({ children }: { children: React.ReactNode }) => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const isLinkHub = pathname === "/links";

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-dvh flex-col bg-page font-sans text-text antialiased">
        <VisitorTracker>
          {isLinkHub ? (
            children
          ) : (
            <div className="mx-auto flex w-full max-w-310 flex-1 flex-col px-(--page-gutter) lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-x-14">
              <SiteHeader />
              <div className="site-content">{children}</div>
              <SiteFooter />
            </div>
          )}
        </VisitorTracker>
        <Scripts />
      </body>
    </html>
  );
};

export const Route = createRootRoute({
  head: () => ({
    links: [
      {
        href: "/assets/avatar.png",
        rel: "icon",
        type: "image/png",
      },
      {
        href: appCss,
        rel: "stylesheet",
      },
    ],
    meta: [
      {
        charSet: "utf-8",
      },
      {
        content: "width=device-width, initial-scale=1",
        name: "viewport",
      },
      {
        title: "Tito | mynameistito.com",
      },
      {
        content:
          "Tito is a developer from New Zealand who likes messing with things and seeing where they go.",
        name: "description",
      },
      ...socialMeta(
        "Tito | mynameistito.com",
        "Tito is a developer from New Zealand who likes messing with things and seeing where they go."
      ),
    ],
    scripts: [
      {
        children:
          "try{document.documentElement.dataset.theme=localStorage.getItem('theme')==='light'?'light':'dark'}catch{}",
      },
      {
        async: true,
        defer: true,
        src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
      },
    ],
  }),
  notFoundComponent: NotFoundPage,
  shellComponent: RootDocument,
});
