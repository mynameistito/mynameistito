import { Link, createFileRoute } from "@tanstack/react-router";
import { Effect } from "effect";

import { PageOpening } from "@/components/page-opening";
import { loadViewCounts } from "@/features/blog/client";
import { formatPostDate, formatViews } from "@/features/blog/format";
import { blogPosts } from "@/features/blog/posts";
import { socialMeta } from "@/features/social/meta";

const BlogIndexPage = () => {
  const views = Route.useLoaderData();

  return (
    <main className="grid gap-8 pt-4 lg:pt-0">
      <PageOpening
        description="Notes on projects, ideas, and things learned along the way."
        title="Blog"
      />

      <ol className="m-0 grid list-none gap-2 p-0">
        {blogPosts.map((post) => {
          const count = views[post.slug] ?? null;

          return (
            <li key={post.slug}>
              <Link
                className="row gap-y-1.5"
                params={{ slug: post.slug }}
                to="/blog/$slug"
              >
                <h2 className="m-0 text-section font-semibold">{post.title}</h2>
                <p className="m-0 max-w-prose text-muted">{post.excerpt}</p>
                <p className="m-0 text-small text-muted">
                  <time dateTime={post.publishedAt}>
                    {formatPostDate(post.publishedAt)}
                  </time>
                  {count !== null && `, ${formatViews(count)}`}
                </p>
              </Link>
            </li>
          );
        })}
      </ol>
    </main>
  );
};

export const Route = createFileRoute("/blog/")({
  component: BlogIndexPage,
  loader: async () => await Effect.runPromise(loadViewCounts(blogPosts)),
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
