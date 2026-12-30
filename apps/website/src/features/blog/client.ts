import { Effect } from "effect";

import { getTurnstileToken } from "@/features/contact/turnstile-client";
import { getBlogViews, recordBlogView } from "@/server/functions/blog-views";
import { loadTurnstileSitekey } from "@/server/functions/contact-turnstile-config";

/** Loads the optional count for each post without failing the whole list.
 * @param posts - The posts displayed on the blog index.
 * @returns Counts by slug, with null for unavailable counts.
 */
export const loadViewCounts = (posts: readonly { readonly slug: string }[]) =>
  Effect.all(
    Object.fromEntries(
      posts.map(
        ({ slug }) =>
          [
            slug,
            Effect.tryPromise(
              async () => await getBlogViews({ data: { slug } })
            ).pipe(Effect.orElseSucceed(() => null)),
          ] as const
      )
    ),
    { concurrency: "unbounded" }
  );

/** Records a view after hydration, never during route preloading.
 * @param slug - The post being read.
 * @returns The updated count, or null if verification or recording fails.
 */
export const recordView = Effect.fn("recordView")(
  function* recordView(slug: string) {
    const sitekey = yield* loadTurnstileSitekey;

    if (sitekey === null || sitekey.length === 0) {
      return null;
    }

    const turnstileToken = yield* Effect.tryPromise(
      async () => await getTurnstileToken(sitekey, "blog-view")
    );

    return yield* Effect.tryPromise(
      async () => await recordBlogView({ data: { slug, turnstileToken } })
    );
  },
  Effect.orElseSucceed(() => null)
);
