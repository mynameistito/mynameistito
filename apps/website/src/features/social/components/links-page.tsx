import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, PenLine } from "lucide-react";
import { useContext } from "react";

import { RoleLogo } from "@/components/experience-section";
import { PageOpening } from "@/components/page-opening";
import { profile } from "@/domain/profile";
import {
  DiscordIcon,
  GitHubIcon,
  SignalIcon,
  XIcon,
} from "@/features/social/components/social-icons";
import {
  fallbackGitHubContributionCount,
  fallbackXProfileStats,
  SocialProfilesContext,
} from "@/features/social/use-social-profiles";

const linkClassName =
  "group grid min-h-19 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-2xl bg-surface px-4 py-3.5 transition-colors hover:bg-line sm:gap-x-4";

/** Renders the profile links and their latest public counts.
 * @returns The Links page.
 */
export const LinksPage = () => {
  const profiles = useContext(SocialProfilesContext);

  const contributions =
    profiles?.github?.totalContributions ?? fallbackGitHubContributionCount;

  const followers = profiles?.x?.followers ?? fallbackXProfileStats.followers;
  const following = profiles?.x?.following ?? fallbackXProfileStats.following;

  const links = [
    {
      label: "GitHub",
      icon: <GitHubIcon />,
      detail: `${contributions.toLocaleString("en-US")} contributions in the last 12 months`,
      href: `https://github.com/${profile.github}`,
    },
    {
      label: "X",
      icon: <XIcon />,
      detail: `${followers.toLocaleString("en-US")} followers, ${following.toLocaleString("en-US")} following`,
      href: `https://x.com/${profile.x}`,
    },
    {
      label: "Writing",
      icon: <PenLine aria-hidden="true" />,
      detail: "Notes and longer-form writing",
      to: "/blog",
    },
    {
      label: "Discord",
      icon: <DiscordIcon />,
      detail: "Fastest way to reach me",
      href: `https://discord.com/users/${profile.discord}`,
    },
    {
      label: "Signal",
      icon: <SignalIcon />,
      detail: "Message me privately",
      href: `https://signal.me/#eu/${profile.signal}`,
    },
    ...profile.experience.map((role) => ({
      label: role.company,
      icon: <RoleLogo role={role} size="small" />,
      detail: role.linkDetail,
      href: role.href,
    })),
  ] as const;

  return (
    <main className="grid max-w-2xl gap-8 pt-4 lg:pt-0">
      <PageOpening title="Links" description="Find me around the web." />
      <nav aria-label="Tito's links" className="grid gap-2">
        {links.map((link) => {
          const Arrow = "to" in link ? ArrowRight : ArrowUpRight;

          const content = (
            <>
              <span className="grid size-8 place-items-center [&>svg]:size-5.5">
                {link.icon}
              </span>
              <span className="grid">
                <span
                  className={link.label === "X" ? "sr-only" : "font-semibold"}
                >
                  {link.label}
                </span>
                <span className="text-small text-muted">{link.detail}</span>
              </span>
              <Arrow
                aria-hidden="true"
                className="text-muted transition-colors group-hover:text-text"
                size={20}
              />
            </>
          );

          return "to" in link ? (
            <Link className={linkClassName} key={link.label} to={link.to}>
              {content}
            </Link>
          ) : (
            <a
              className={linkClassName}
              href={link.href}
              key={link.label}
              rel="noreferrer"
              target="_blank"
            >
              {content}
              <span className="sr-only">Opens in a new tab</span>
            </a>
          );
        })}
      </nav>
    </main>
  );
};
