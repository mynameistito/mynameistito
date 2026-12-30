import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { ExperienceSection } from "@/components/experience-section";
import { profile } from "@/domain/profile";
import type { ActivitySummary } from "@/features/home/activity";
import { ActivityTotals } from "@/features/home/components/activity-totals";
import { SkyStage } from "@/features/home/components/sky-stage";
import type { Weather } from "@/features/home/weather";
import { FeaturedProjects } from "@/features/projects/components/featured-projects";
import { isProjectVisible } from "@/features/projects/project";
import { siteUrl, socialMeta } from "@/features/social/meta";
import { getActivity } from "@/server/functions/activity";
import { getProjects } from "@/server/functions/projects";
import { getWeather } from "@/server/functions/weather";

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

/** Keeps the home page available when the weather fails to load.
 * @returns The weather, or `null` when the request fails.
 */
const safelyGetWeather = async () => {
  try {
    return await getWeather();
  } catch {
    return null;
  }
};

const refreshIntervalMs = 15 * 60 * 1000;

/** Keeps the weather current on a page that stays open, or is returned to.
 * @param initial - The weather the page loaded with.
 * @param loadedAt - When the page loaded it, in milliseconds.
 * @returns The newest weather, keeping the last reading when a request fails.
 */
const useCurrentWeather = (initial: Weather | null, loadedAt: number) => {
  const [latest, setLatest] = useState<Weather | null>(null);

  useEffect(() => {
    let checkedAt = loadedAt;

    const refreshWhenDue = async () => {
      if (
        document.visibilityState !== "visible" ||
        Date.now() - checkedAt < refreshIntervalMs
      ) {
        return;
      }

      const previousCheck = checkedAt;
      checkedAt = Date.now();
      const weather = await safelyGetWeather();

      if (weather === null) {
        checkedAt = previousCheck;
      } else {
        setLatest(weather);
      }
    };

    const refresh = () => {
      void refreshWhenDue();
    };

    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadedAt]);

  return latest ?? initial;
};

const Home = () => {
  const { activity, projects, renderedAt, weather } = Route.useLoaderData();

  const currentWeather = useCurrentWeather(weather, renderedAt);

  const featuredProjects = projects
    .filter((project) => project.featured)
    .slice(0, 3);

  return (
    <main className="grid gap-16">
      <SkyStage renderedAt={renderedAt} weather={currentWeather} />
      {featuredProjects.length > 0 && (
        <FeaturedProjects
          projects={featuredProjects}
          total={projects.filter(isProjectVisible).length}
        />
      )}
      <ExperienceSection />
      <ActivityTotals {...activity} />
      <section
        aria-labelledby="chat-title"
        className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4"
      >
        <div>
          <h2 className="m-0 text-section font-semibold" id="chat-title">
            Want to chat?
          </h2>
          <p className="m-0 text-muted">
            Hit me up. Discord is the fastest way to reach me.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a
            className="button button-primary"
            href={`https://discord.com/users/${profile.discord}`}
            rel="noreferrer"
            target="_blank"
          >
            Message on Discord
          </a>
          <Link className="button button-secondary" to="/contact">
            Other ways
          </Link>
        </div>
      </section>
    </main>
  );
};

export const Route = createFileRoute("/")({
  loader: async () => {
    const [projects, activity, weather] = await Promise.all([
      getProjects(),
      safelyGetActivity(),
      safelyGetWeather(),
    ]);

    return { activity, projects, weather, renderedAt: Date.now() };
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
