import { Link, createFileRoute } from "@tanstack/react-router";

import { PageOpening } from "@/components/page-opening";
import { formatPostDate, formatViews } from "@/features/blog/format";
import { blogPosts } from "@/features/blog/posts";
import { socialMeta } from "@/features/social/meta";
import { getBlogViews } from "@/server/functions/blog-views";

type BlogViews = Readonly<Record<string, number | null>>;

/** Keeps the post list available when the optional view counter is unavailable.
 * @param slug - The post slug to look up.
 * @returns The count, or `null` when the request fails.
 */
const safelyGetBlogViews = async (slug: string) => {
  try {
    return await getBlogViews({ data: { slug } });
  } catch {
    return null;
  }
};

const BlogIndexPage = () => {
  const views = Route.useLoaderData();

  return (
    <main className="page-shell pb-18 md:pb-20">
      <PageOpening
        description="Notes on projects, ideas, and things learned along the way."
        title="Blog"
      />

      <ol className="m-0 grid list-none gap-14 p-0 md:gap-22">
        {blogPosts.map((post) => {
          const count = views[post.slug] ?? null;

          return (
            <li key={post.slug}>
              <article className="grid gap-3 md:gap-4.5">
                <h2 className="m-0 text-hero font-bold">
                  <Link
                    className="transition-colors hover:text-accent"
                    params={{ slug: post.slug }}
                    to="/blog/$slug"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="m-0 max-w-[720px] text-intro text-muted">
                  {post.excerpt}
                </p>
                <p className="m-0 text-muted">
                  <time dateTime={post.publishedAt}>
                    {formatPostDate(post.publishedAt)}
                  </time>
                  {count !== null && `, ${formatViews(count)}`}
                </p>
              </article>
            </li>
          );
        })}
      </ol>
    </main>
  );
};

export const Route = createFileRoute("/blog/")({
  component: BlogIndexPage,
  loader: async (): Promise<BlogViews> => {
    const views = await Promise.all(
      blogPosts.map(async (post) => {
        const count = await safelyGetBlogViews(post.slug);

        return [post.slug, count] as const;
      })
    );

    return Object.fromEntries(views);
  },
  head: () => ({
    meta: [
      { title: "Blog | Tito" },
      {
        content: "Notes on projects, ideas, and things learned along the way.",
        name: "description",
      },
      ...socialMeta(
        "Blog | Tito",
        "Notes on projects, ideas, and things learned along the way."
      ),
    ],
  }),
});
