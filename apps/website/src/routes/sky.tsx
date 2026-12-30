import { createFileRoute, notFound } from "@tanstack/react-router";

import { SkyPreviewPage } from "@/features/home/components/sky-preview-page";
import {
  isSkyPreviewEnabled,
  parseSkyPreview,
} from "@/features/home/sky-preview";
import type { SkyPreviewSearch } from "@/features/home/sky-preview";

const SkyRoute = () => {
  const navigate = Route.useNavigate();

  return (
    <SkyPreviewPage
      onChange={(search) => {
        void navigate({ replace: true, resetScroll: false, search });
      }}
      preview={parseSkyPreview(Route.useSearch())}
    />
  );
};

export const Route = createFileRoute("/sky")({
  // Filling in defaults here would redirect before a locked build can return its 404.
  validateSearch: (search: SkyPreviewSearch) => search,
  loader: () => {
    if (!isSkyPreviewEnabled()) {
      throw Object.assign(new Error("Page not found."), notFound());
    }
  },
  component: SkyRoute,
  head: () => ({
    meta: [
      { title: "Sky test | Tito" },
      { content: "noindex", name: "robots" },
    ],
  }),
});
