import { Effect } from "effect";
import { catch as catchEffect } from "effect/Effect";
import { createContext, useEffect, useState } from "react";

import type { SocialProfileData } from "@/features/social/profiles";
import { getSocialProfiles } from "@/server/functions/social-profiles";

/** Shares a single profile request between the footer and the Links page. */
export const SocialProfilesContext = createContext<SocialProfileData | null>(
  null
);

// Public profile snapshots collected on 2026-10-13; refresh these with the graph data.
/** GitHub contributions shown until live profile data loads. */
export const fallbackGitHubContributionCount = 15_486;

/** X profile counts shown until live profile data loads. */
export const fallbackXProfileStats = {
  following: 1136,
  followers: 689,
} as const;

/** Loads public social profile details once after hydration.
 * @returns The profile details, or `null` until they load or when loading fails.
 */
export const useSocialProfiles = (): SocialProfileData | null => {
  const [profiles, setProfiles] = useState<SocialProfileData | null>(null);

  useEffect(() => {
    let isMounted = true;

    const request = Effect.tryPromise(
      async () => await getSocialProfiles()
    ).pipe(catchEffect(() => Effect.succeed(null)));

    const loadProfiles = async () => {
      const data = await Effect.runPromise(request);

      if (isMounted && data) {
        setProfiles(data);
      }
    };

    void loadProfiles();

    return () => {
      isMounted = false;
    };
  }, []);

  return profiles;
};
