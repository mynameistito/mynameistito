import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";

import { SkyScene } from "@/features/home/components/sky-stage";
import {
  parseSkyPreview,
  previewTimes,
  previewWeathers,
  previewWinds,
  skyForPreview,
} from "@/features/home/sky-preview";
import type { SkyPreview } from "@/features/home/sky-preview";
import { getPreviewToolsEnabled } from "@/server/functions/preview-tools";

const controls = [
  { label: "Time", name: "time", options: previewTimes },
  { label: "Weather", name: "weather", options: previewWeathers },
  { label: "Wind", name: "wind", options: previewWinds },
] as const;

const SkyPreviewPage = () => {
  const preview = Route.useSearch();
  const navigate = Route.useNavigate();

  const choose = (name: keyof SkyPreview, value: string | null) => {
    void navigate({
      replace: true,
      resetScroll: false,
      search: parseSkyPreview({ ...preview, [name]: value }),
    });
  };

  return (
    <main className="grid gap-8 pt-4 lg:pt-0">
      <SkyScene {...skyForPreview(preview)} />
      {controls.map(({ label, name, options }) => (
        <div className="grid min-w-0 gap-2" key={name}>
          <h2 className="m-0 font-semibold">{label}</h2>
          <div className="overflow-x-auto">
            <SegmentedControl
              aria-label={label}
              className="segmented w-max"
              onValueChange={(value) => {
                choose(name, value);
              }}
              value={preview[name]}
            >
              <SegmentedControlIndicator className="segmented-indicator" />
              {options.map((option) => (
                <SegmentedControlItem
                  className="segmented-item capitalize"
                  key={option}
                  value={option}
                >
                  {option.replace("-", " ")}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
        </div>
      ))}
    </main>
  );
};

export const Route = createFileRoute("/sky")({
  validateSearch: parseSkyPreview,
  loader: async () => {
    if (!(await getPreviewToolsEnabled())) {
      throw Object.assign(new Error("Page not found."), notFound());
    }
  },
  component: SkyPreviewPage,
  head: () => ({
    meta: [
      { title: "Sky test | Tito" },
      { content: "noindex", name: "robots" },
    ],
  }),
});
