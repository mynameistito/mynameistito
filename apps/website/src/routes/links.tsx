import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { AvatarTile } from "@/components/avatar-tile";
import { profile } from "@/domain/profile";
import { socialMeta } from "@/features/social/meta";
import {
  fallbackGitHubContributionCount,
  fallbackXProfileStats,
  useSocialProfiles,
} from "@/features/social/use-social-profiles";

const LinksPage = () => {
  const profiles = useSocialProfiles();

  const contributions =
    profiles?.github?.totalContributions ?? fallbackGitHubContributionCount;

  const followers = profiles?.x?.followers ?? fallbackXProfileStats.followers;
  const following = profiles?.x?.following ?? fallbackXProfileStats.following;

  const links = [
    {
      label: "GitHub",
      detail: `Projects and open source. ${contributions.toLocaleString("en-US")} contributions in the last 12 months`,
      href: `https://github.com/${profile.github}`,
    },
    {
      label: "X",
      detail: `Thoughts and updates. ${followers.toLocaleString("en-US")} followers, ${following.toLocaleString("en-US")} following`,
      href: `https://x.com/${profile.x}`,
    },
    {
      label: "Writing",
      detail: "Notes and longer-form writing",
      href: "/blog",
    },
    {
      label: "Discord",
      detail: "Fastest way to reach me",
      href: `https://discord.com/users/${profile.discord}`,
    },
    {
      label: "Signal",
      detail: "Message me privately",
      href: `https://signal.me/#eu/${profile.signal}`,
    },
    { label: "KZG", detail: "Game servers", href: "https://kzg.gg" },
    {
      label: "gamehostbros",
      detail: "Game server hosting",
      href: "https://gamehostbros.com",
    },
  ];

  return (
    <main className="mx-auto grid w-full max-w-lg flex-1 content-center gap-8 px-5 py-14">
      <header className="flex items-center gap-4">
        <AvatarTile className="size-18 rounded-2xl" />
        <div>
          <h1 className="m-0 text-title font-semibold">{profile.name}</h1>
          <p className="m-0 text-muted">@{profile.x}</p>
        </div>
      </header>
      <nav aria-label="Tito's links" className="grid gap-2">
        {links.map((link) => {
          const isExternal = !link.href.startsWith("/");

          return (
            <a
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-2xl bg-surface px-4.5 py-3.5 transition-colors hover:bg-line"
              href={link.href}
              key={link.label}
              rel={isExternal ? "noreferrer" : undefined}
              target={isExternal ? "_blank" : undefined}
            >
              <span className="grid">
                <span className="font-semibold">{link.label}</span>
                <span className="text-small text-muted">{link.detail}</span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="text-muted transition-colors group-hover:text-text"
                size={20}
              />
              {isExternal && (
                <span className="sr-only">Opens in a new tab</span>
              )}
            </a>
          );
        })}
      </nav>
      <Link className="link-accent" to="/">
        Back to portfolio
      </Link>
    </main>
  );
};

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
