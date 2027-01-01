import { createFileRoute } from "@tanstack/react-router";

import { LinksPage } from "@/features/social/components/links-page";
import { socialMeta } from "@/features/social/meta";

export const Route = createFileRoute("/links")({
  component: LinksPage,
  head: () => ({
    meta: [
      { title: "Links | Tito" },
      { content: "Find Tito around the web.", name: "description" },
      ...socialMeta("Links | Tito", "Find Tito around the web."),
    ],
  }),
});
