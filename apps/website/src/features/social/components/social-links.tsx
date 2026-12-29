import { ArrowUpRight } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent, KeyboardEvent } from "react";

import { profile } from "@/domain/profile";
import { buildCalendar } from "@/features/ai-usage/analytics";
import type { SocialProfileData } from "@/features/social/profiles";
import {
  fallbackGitHubContributionCount,
  fallbackXProfileStats,
  useSocialProfiles,
} from "@/features/social/use-social-profiles";

const socialItems = [
  {
    label: "GitHub",
    href: `https://github.com/${profile.github}`,
  },
  { label: "X", href: `https://x.com/${profile.x}` },
  { label: "Tokscale", href: "/ai" },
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
      <span className="social-hover-card-follow">Follow</span>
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
        <span className="social-hover-card-link">
          View AI dashboard <ArrowUpRight aria-hidden="true" size={13} />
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
      <span className="social-hover-card-link">
        View AI dashboard <ArrowUpRight aria-hidden="true" size={13} />
      </span>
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
  const [activeItem, setActiveItem] = useState<SocialItem | null>(null);

  const profileData = useSocialProfiles();
  const [panelLeft, setPanelLeft] = useState<number | null>(null);
  const linksRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLAnchorElement | null>(null);
  const triggerRef = useRef<HTMLAnchorElement | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchActivationRef = useRef(false);
  const touchWasOpenRef = useRef(false);

  useLayoutEffect(() => {
    let observer: ResizeObserver | undefined;

    if (
      activeItem === null ||
      !linksRef.current ||
      !panelRef.current ||
      !triggerRef.current
    ) {
      setPanelLeft(null);
    } else {
      const updatePanelPosition = () => {
        const panel = panelRef.current;
        const trigger = triggerRef.current;
        const dock = linksRef.current;

        if (!panel || !trigger || !dock) {
          return;
        }

        const panelWidth = panel.getBoundingClientRect().width;

        const triggerCenter =
          trigger.getBoundingClientRect().left + trigger.offsetWidth / 2;

        const minCenter = panelWidth / 2 + 12;
        const maxCenter = window.innerWidth - minCenter;

        const viewportCenter = Math.max(
          minCenter,
          Math.min(triggerCenter, maxCenter)
        );

        const position = viewportCenter - dock.getBoundingClientRect().left;
        panel.style.setProperty("--panel-left", `${position}px`);
        setPanelLeft(position);
      };

      updatePanelPosition();
      observer = new ResizeObserver(updatePanelPosition);
      observer.observe(document.documentElement);
      observer.observe(linksRef.current);
      observer.observe(panelRef.current);
      observer.observe(triggerRef.current);
    }

    return () => observer?.disconnect();
  }, [activeItem]);

  const cancelPendingClose = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const closePreview = () => {
    cancelPendingClose();
    setActiveItem(null);
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (
      !(event.relatedTarget instanceof Node) ||
      linksRef.current?.contains(event.relatedTarget) !== true
    ) {
      closePreview();
    }
  };

  const handleEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      closePreview();
    }
  };

  const handlePointerLeave = (pointerType: string) => {
    if (pointerType === "mouse") {
      closeTimeoutRef.current = setTimeout(closePreview, 140);
    }
  };

  return (
    <nav
      aria-label="Social"
      className="relative z-10 flex gap-5 lg:gap-8"
      ref={linksRef}
    >
      {socialItems.map((item) => (
        <a
          className="transition-colors hover:text-text"
          href={item.href}
          key={item.label}
          onBlur={handleBlur}
          onClick={(event) => {
            if (touchActivationRef.current && !touchWasOpenRef.current) {
              event.preventDefault();
              setActiveItem(item);
              triggerRef.current = event.currentTarget;
            }

            touchActivationRef.current = false;
            touchWasOpenRef.current = false;
          }}
          onFocus={(event) => {
            setActiveItem(item);
            triggerRef.current = event.currentTarget;
          }}
          onKeyDown={handleEscape}
          onPointerDown={(event) => {
            touchActivationRef.current = event.pointerType === "touch";
            touchWasOpenRef.current = activeItem?.label === item.label;
          }}
          onPointerEnter={(event) => {
            cancelPendingClose();

            if (event.pointerType === "mouse") {
              setActiveItem(item);
              triggerRef.current = event.currentTarget;
            }
          }}
          onPointerLeave={(event) => {
            handlePointerLeave(event.pointerType);
          }}
          rel={item.href.startsWith("/") ? undefined : "noreferrer"}
          target={item.href.startsWith("/") ? undefined : "_blank"}
        >
          {item.label}
        </a>
      ))}
      {activeItem && (
        <a
          aria-hidden={panelLeft === null}
          className="social-hover-card"
          data-platform={activeItem.label.toLowerCase()}
          href={activeItem.href}
          onBlur={handleBlur}
          onKeyDown={handleEscape}
          onPointerEnter={cancelPendingClose}
          onPointerLeave={(event) => {
            handlePointerLeave(event.pointerType);
          }}
          ref={panelRef}
          rel={activeItem.href.startsWith("/") ? undefined : "noreferrer"}
          tabIndex={panelLeft === null ? -1 : 0}
          target={activeItem.href.startsWith("/") ? undefined : "_blank"}
        >
          {renderSocialPreview(activeItem, profileData)}
        </a>
      )}
    </nav>
  );
};
