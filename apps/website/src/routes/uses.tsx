import { createFileRoute } from "@tanstack/react-router";

import { socialMeta } from "@/features/social/meta";
import { UsesPage } from "@/features/uses/components/uses-page";

const title = "Uses | Tito";

const description =
  "The hardware, software, development tools and infrastructure Tito uses.";

export const Route = createFileRoute("/uses")({
  component: UsesPage,
  head: () => ({
    meta: [
      { title },
      { content: description, name: "description" },
      ...socialMeta(title, description),
    ],
  }),
});
