import { createFileRoute } from "@tanstack/react-router";

import { AvatarFigure } from "@/components/avatar-figure";
import { profile } from "@/domain/profile";
import { socialMeta } from "@/features/social/meta";

const [introduction, ...details] = profile.introduction;

const AboutPage = () => (
  <main className="avatar-opening about-opening pb-18">
    <AvatarFigure />
    <div className="page-shell relative z-10 max-md:pt-8">
      <div className="grid gap-6 md:max-w-[37.5vw] lg:gap-8 2xl:max-w-[540px]">
        <h1 className="m-0 text-page-title font-bold">About Tito</h1>
        <p className="m-0 text-xl leading-introduction font-medium lg:text-2xl lg:leading-introduction">
          {introduction}
        </p>
        {details.map((paragraph) => (
          <p
            className="m-0 text-lg leading-relaxed text-muted lg:text-xl lg:leading-relaxed"
            key={paragraph}
          >
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  </main>
);

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "About | Tito" },
      {
        content: "About Tito, a developer from New Zealand.",
        name: "description",
      },
      ...socialMeta(
        "About | Tito",
        "About Tito, a developer from New Zealand."
      ),
    ],
  }),
});
