import { Link, createFileRoute } from "@tanstack/react-router";

import { AvatarFigure } from "@/components/avatar-figure";
import { ExperienceSection } from "@/components/experience-section";
import { profile } from "@/domain/profile";
import type { ActivitySummary } from "@/features/home/activity";
import { ActivityTotals } from "@/features/home/components/activity-totals";
import { FeaturedProjects } from "@/features/projects/components/featured-projects";
import { isProjectVisible } from "@/features/projects/project";
import { siteUrl, socialMeta } from "@/features/social/meta";
import { getActivity } from "@/server/functions/activity";
import { getProjects } from "@/server/functions/projects";

const emptyActivity: ActivitySummary = {
  packages: null,
  pullRequests: null,
  usage: null,
};

/** Keeps the home page available when the optional totals fail to load.
 * @returns The totals, or an empty summary when the request fails.
 */
const safelyGetActivity = async (): Promise<ActivitySummary> => {
  try {
    return await getActivity();
  } catch {
    return emptyActivity;
  }
};

const Home = () => {
  const { activity, projects } = Route.useLoaderData();

  return (
    <main>
      <section
        aria-label="Introduction"
        className="avatar-opening home-opening"
      >
        <AvatarFigure />
        <div className="page-shell relative grid justify-items-start gap-6 max-md:pt-6.5 md:gap-7">
          <h1 className="m-0 text-hero font-bold text-balance md:max-w-[39vw] md:text-wrap 2xl:max-w-[560px]">
            I like messing with things and seeing where they go.
          </h1>
          <p className="m-0 pt-11 text-lg text-muted md:max-w-[34vw] md:pt-0 md:text-xl md:leading-normal lg:max-w-[440px]">
            I&apos;m a developer from New Zealand. I build tools, services, and
            experiments around whatever has my attention.
          </p>
          <div className="hidden gap-3 pt-2 md:flex">
            <Link className="button button-primary" to="/projects">
              See projects
            </Link>
            <Link className="button button-secondary" to="/contact">
              Hit me up
            </Link>
          </div>
        </div>
      </section>

      <div className="page-shell grid gap-18 pt-18 pb-14 md:gap-34 md:pt-30 md:pb-24">
        <FeaturedProjects
          projects={projects.filter((project) => project.featured).slice(0, 3)}
          total={projects.filter(isProjectVisible).length}
        />
        <ExperienceSection />
        <ActivityTotals {...activity} />
      </div>

      <section
        aria-labelledby="chat-title"
        className="hidden bg-surface pt-40 pb-5 md:block"
      >
        <div className="page-shell grid justify-items-start gap-6">
          <h2 className="m-0 text-band font-bold" id="chat-title">
            Want to chat?
          </h2>
          <p className="m-0 text-xl leading-normal text-muted">
            Hit me up. Discord is the fastest way to reach me.
          </p>
          <Link className="button button-primary" to="/contact">
            Hit me up
          </Link>
        </div>
      </section>
    </main>
  );
};

export const Route = createFileRoute("/")({
  loader: async () => {
    const [projects, activity] = await Promise.all([
      getProjects(),
      safelyGetActivity(),
    ]);

    return { activity, projects };
  },
  component: Home,
  head: () => ({
    links: [
      {
        href: new URL("/discord-embed.json", siteUrl).href,
        rel: "discord:component-embed",
        type: "application/json",
      },
    ],
    meta: [
      { title: "Tito - @mynameistito" },
      {
        content: `${profile.name} is a developer from New Zealand who likes messing with things and seeing where they go.`,
        name: "description",
      },
      ...socialMeta(
        "Tito - @mynameistito",
        `${profile.name} is a developer from New Zealand who likes messing with things and seeing where they go.`
      ),
    ],
  }),
});
