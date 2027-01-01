import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@ui-sdk/react/hover-card";
import { useContext } from "react";

import { profile } from "@/domain/profile";
import { buildCalendar } from "@/features/ai-usage/analytics";
import {
  GitHubIcon,
  TokscaleIcon,
  XIcon,
} from "@/features/social/components/social-icons";
import type { SocialProfileData } from "@/features/social/profiles";
import {
  fallbackGitHubContributionCount,
  fallbackXProfileStats,
  SocialProfilesContext,
} from "@/features/social/use-social-profiles";

const socialItems = [
  {
    label: "GitHub",
    Icon: GitHubIcon,
    href: `https://github.com/${profile.github}`,
  },
  { label: "X", Icon: XIcon, href: `https://x.com/${profile.x}` },
  { label: "Tokscale", Icon: TokscaleIcon, href: "/ai" },
] as const;

type SocialItem = (typeof socialItems)[number];

const githubContributionGrid = [
  "00021311121111101130114222122111110110111010141112242",
  "00131311111114111230112331121222311142111111122211241",
  "00011211322111111120113221221231321141122111131111231",
  "11111310211112112121112412211121111121111110211121320",
  "00111311211111111210212312211211131131101110421111210",
  "01121111211123111121113323222221031122111111321111230",
  "00311101211121111211113211111110011231211101421111320",
] as const;

const fallbackGitHubOrganizations = [
  {
    name: "AWOEKN",
    avatar: "https://avatars.githubusercontent.com/u/97769475?v=4",
  },
  {
    name: "KZG-GameServers",
    avatar: "https://avatars.githubusercontent.com/u/117255818?v=4",
  },
] as const;

const GitHubHoverCard = ({
  data,
}: {
  readonly data: SocialProfileData["github"];
}) => {
  const weeks =
    data?.weeks ??
    Array.from({ length: 53 }, (_, week) =>
      githubContributionGrid.map((row) => Number(row[week] ?? 0))
    );

  const contributionCount =
    data?.totalContributions ?? fallbackGitHubContributionCount;

  const organizations = data?.organizations ?? fallbackGitHubOrganizations;

  return (
    <>
      <span className="social-hover-card-profile">
        <img
          alt=""
          height={40}
          src={data?.avatarUrl ?? profile.avatar}
          width={40}
        />
        <span>
          <strong>{data?.handle ?? profile.github}</strong>
          <span className="social-hover-card-detail">
            {contributionCount.toLocaleString()} contributions in the last 12
            months
          </span>
        </span>
      </span>
      <span className="social-hover-card-organizations">
        <span className="social-hover-card-label">Organizations</span>
        <span className="social-hover-card-org-list">
          {organizations.map((organization) => (
            <span className="social-hover-card-org" key={organization.name}>
              <img
                alt=""
                height={14}
                src={
                  "avatarUrl" in organization
                    ? organization.avatarUrl
                    : organization.avatar
                }
                width={14}
              />
              <span>@{organization.name}</span>
            </span>
          ))}
        </span>
      </span>
      <figure
        aria-label={`GitHub contribution graph, ${contributionCount.toLocaleString()} contributions in the last 12 months`}
        className="social-hover-card-contribution-grid"
        style={{ "--week-count": weeks.length }}
      >
        {weeks.map((week, weekIndex) => (
          <span className="social-hover-card-contribution-week" key={weekIndex}>
            {week.map((level, day) => (
              <span
                aria-hidden="true"
                className="social-hover-card-contribution-day"
                data-level={level}
                key={`${weekIndex}-${day}`}
              />
            ))}
          </span>
        ))}
      </figure>
    </>
  );
};

const XHoverCard = ({ data }: { readonly data: SocialProfileData["x"] }) => (
  <>
    <span
      aria-hidden="true"
      className="social-hover-card-cover"
      style={
        data?.bannerUrl === undefined ||
        data.bannerUrl === null ||
        data.bannerUrl.length === 0
          ? undefined
          : { "--cover-image": `url("${data.bannerUrl}")` }
      }
    >
      <span>𝕏</span>
    </span>
    <span className="social-hover-card-x-profile">
      <img
        alt=""
        height={48}
        src={data?.avatarUrl ?? profile.avatar}
        width={48}
      />
      <span>
        <strong>{data?.name ?? profile.name}</strong>
        <span className="social-hover-card-detail">
          @{data?.handle ?? profile.x}
        </span>
      </span>
    </span>
    <span className="social-hover-card-bio">
      {data?.description ?? "👋 @KZG_AU | @gamehostbros"}
      {data?.location !== undefined && data.location.length > 0
        ? ` · ${data.location}`
        : " · New Zealand"}
    </span>
    <span className="social-hover-card-stats">
      <span>
        <strong>
          {(
            data?.following ?? fallbackXProfileStats.following
          ).toLocaleString()}
        </strong>{" "}
        Following
      </span>
      <span>
        <strong>
          {(
            data?.followers ?? fallbackXProfileStats.followers
          ).toLocaleString()}
        </strong>{" "}
        Followers
      </span>
    </span>
  </>
);

const TokscaleHoverCard = ({
  data,
}: {
  readonly data: SocialProfileData["tokscale"];
}) => {
  if (!data) {
    return (
      <span className="social-hover-card-empty">
        <strong>AI usage</strong>
        <span className="social-hover-card-detail">
          Usage data is updating. Open the dashboard for the latest snapshot.
        </span>
      </span>
    );
  }

  const weeks = buildCalendar(data.contributions);
  const count = data.stats.totalTokens;

  return (
    <>
      <span className="social-hover-card-profile">
        <img alt="" height={40} src={profile.avatar} width={40} />
        <span>
          <strong>{profile.name}</strong>
          <span className="social-hover-card-detail">@{profile.tokscale}</span>
        </span>
      </span>
      <span className="social-hover-card-detail">
        {count.toLocaleString()} tokens · $
        {data.stats.totalCost.toLocaleString("en-US", {
          maximumFractionDigits: 2,
        })}{" "}
        estimated spend · {data.stats.activeDays.toLocaleString()} active days
      </span>
      <figure
        aria-label="Tokscale token usage heatmap for the last year"
        className="social-hover-card-contribution-grid"
        style={{ "--week-count": weeks.length }}
      >
        {weeks.map((week, weekIndex) => (
          <span className="social-hover-card-contribution-week" key={weekIndex}>
            {week.map((day, dayIndex) => (
              <span
                aria-hidden="true"
                className="social-hover-card-contribution-day"
                data-level={day?.intensity ?? 0}
                key={`${weekIndex}-${dayIndex}`}
              />
            ))}
          </span>
        ))}
      </figure>
    </>
  );
};

/** Selects the hover-card content for a social provider.
 * @param item - The active social link.
 * @param data - The loaded public profile data.
 * @returns The active provider's matching preview.
 */
const renderSocialPreview = (
  item: SocialItem,
  data: SocialProfileData | null
) => {
  if (item.label === "GitHub") {
    return <GitHubHoverCard data={data?.github ?? null} />;
  }

  if (item.label === "X") {
    return <XHoverCard data={data?.x ?? null} />;
  }

  return <TokscaleHoverCard data={data?.tokscale ?? null} />;
};

/** Renders the footer's social links with a profile preview on hover.
 * @returns The social navigation.
 */
export const SocialLinks = () => {
  const profileData = useContext(SocialProfilesContext);

  return (
    <nav aria-label="Social" className="-ml-2.5 flex">
      {socialItems.map((item) => {
        const isExternal = !item.href.startsWith("/");

        return (
          <HoverCard closeDelay={150} delay={200} key={item.label}>
            <HoverCardTrigger
              aria-label={item.label}
              className="icon-button"
              href={item.href}
              rel={isExternal ? "noreferrer" : undefined}
              target={isExternal ? "_blank" : undefined}
            >
              <item.Icon />
            </HoverCardTrigger>
            <HoverCardContent
              className="popup social-hover-card"
              collisionPadding={12}
              data-platform={item.label.toLowerCase()}
              side="top"
              sideOffset={12}
            >
              {renderSocialPreview(item, profileData)}
            </HoverCardContent>
          </HoverCard>
        );
      })}
    </nav>
  );
};
