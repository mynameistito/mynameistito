import { Link, createFileRoute } from "@tanstack/react-router";

import { AvatarTile } from "@/components/avatar-tile";
import { ExperienceSection } from "@/components/experience-section";
import { profile } from "@/domain/profile";
import { Headphones } from "@/features/secrets/components/headphones";
import { socialMeta } from "@/features/social/meta";

const [introduction, ...details] = profile.introduction;

const AboutPage = () => (
  <main className="grid gap-16 pt-4 lg:pt-0">
    <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_260px] md:gap-14">
      <div className="grid gap-5">
        <h1 className="m-0 text-title font-semibold">About Tito</h1>
        <p className="m-0 text-xl leading-relaxed">{introduction}</p>
        {details.map((paragraph) => (
          <p
            className="m-0 text-name leading-relaxed text-muted"
            key={paragraph}
          >
            {paragraph}
          </p>
        ))}
        <Link
          className="button button-primary justify-self-start"
          to="/contact"
        >
          Hit me up
        </Link>
      </div>
      <div className="relative aspect-square w-full self-start max-md:order-first max-md:w-40">
        <AvatarTile className="size-full rounded-3xl" />
        <Headphones />
      </div>
    </div>
    <ExperienceSection />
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
