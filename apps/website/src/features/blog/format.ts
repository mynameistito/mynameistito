const postDateFormat = new Intl.DateTimeFormat("en-NZ", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

/** Formats a post's calendar date the same way on the server and in every time zone.
 * @param publishedAt - The post's `YYYY-MM-DD` date.
 * @returns The long date, such as `14 October 2026`.
 */
export const formatPostDate = (publishedAt: string): string =>
  postDateFormat.format(new Date(`${publishedAt}T12:00:00Z`));

/** Labels a post's view count.
 * @param views - The number of recorded views.
 * @returns The count with its unit.
 */
export const formatViews = (views: number): string =>
  `${views.toLocaleString("en-US")} ${views === 1 ? "view" : "views"}`;
