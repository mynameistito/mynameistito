import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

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
    <main className="page-shell grid min-h-dvh content-center gap-9 py-16">
      <header className="grid gap-1">
        <h1 className="m-0 text-total font-bold">{profile.name}</h1>
        <p className="m-0 text-lead text-muted">@{profile.x}</p>
      </header>
      <nav aria-label="Tito's links" className="grid gap-5.5">
        {links.map((link) => {
          const isExternal = !link.href.startsWith("/");

          return (
            <a
              className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-0.5 md:grid-cols-[220px_minmax(0,1fr)_auto]"
              href={link.href}
              key={link.label}
              rel={isExternal ? "noreferrer" : undefined}
              target={isExternal ? "_blank" : undefined}
            >
              <span className="text-destination font-semibold transition-colors group-hover:text-accent">
                {link.label}
              </span>
              <span className="text-copy text-muted max-md:order-last">
                {link.detail}
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="text-accent"
                size={22}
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
