import type { PullRequestState } from "@/features/open-source/contributions";

/** Whether a pull request is listed and counted for visitors.
 * @param state - The pull request's current state.
 * @returns True unless it was closed without merging.
 */
export const isVisiblePullRequest = (state: PullRequestState): boolean =>
  state !== "Closed";
