import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";

import { formatPostDate, formatViews } from "@/features/blog/format";
import { getBlogPost } from "@/features/blog/posts";
import { getTurnstileToken } from "@/features/contact/turnstile-client";
import { socialMeta } from "@/features/social/meta";
import { recordBlogView } from "@/server/functions/blog-views";
import { getTurnstileSitekey } from "@/server/functions/contact-turnstile-config";

const markdownComponents: Components = {
  a: ({ children, href }) => (
    <a className="underline" href={href}>
      {children}
    </a>
  ),
  h2: ({ children }) => (
    <h2 className="mt-4 mb-0 text-section font-semibold">{children}</h2>
  ),
  p: ({ children }) => (
    <p className="m-0 text-name leading-article">{children}</p>
  ),
};

const BlogPostPage = () => {
  const { slug } = Route.useParams();
  const post = Route.useLoaderData();
  const [views, setViews] = useState<number | null>(null);

  // oxlint-disable-next-line react-doctor/tanstack-start-no-useeffect-fetch -- View recording must happen after hydration, not during loader preloads.
  useEffect(() => {
    let cancelled = false;

    const recordView = async () => {
      try {
        const sitekey = await getTurnstileSitekey();

        if (cancelled || sitekey === null || sitekey.length === 0) {
          return;
        }

        const turnstileToken = await getTurnstileToken(sitekey, "blog-view");

        if (cancelled) {
          return;
        }

        const count = await recordBlogView({
          data: { slug, turnstileToken },
        });

        if (!cancelled) {
          setViews(count);
        }
      } catch {
        if (!cancelled) {
          setViews(null);
        }
      }
    };

    void recordView();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <main className="pt-4 lg:pt-0">
      <article className="grid max-w-170 gap-8">
        <header className="grid gap-3">
          <Link className="link-accent" to="/blog">
            All posts
          </Link>
          <h1 className="m-0 text-hero font-semibold text-balance wrap-break-word">
            {post.title}
          </h1>
          <p aria-live="polite" className="m-0 text-muted">
            <time dateTime={post.publishedAt}>
              {formatPostDate(post.publishedAt)}
            </time>
            {views !== null && `, ${formatViews(views)}`}
          </p>
        </header>
        <div className="grid gap-5">
          <ReactMarkdown components={markdownComponents}>
            {post.body}
          </ReactMarkdown>
        </div>
      </article>
    </main>
  );
};

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPostPage,
  loader: ({ params }) => {
    const post = getBlogPost(params.slug);

    if (!post) {
      throw Object.assign(new Error("Blog post not found."), notFound());
    }

    return post;
  },
  head: ({ params }) => {
    const post = getBlogPost(params.slug);

    if (!post) {
      return { meta: [{ title: "Post not found | Tito" }] };
    }

    return {
      meta: [
        { title: `${post.title} | Tito` },
        { content: post.excerpt, name: "description" },
        ...socialMeta(`${post.title} | Tito`, post.excerpt),
      ],
    };
  },
  notFoundComponent: () => (
    <main className="grid gap-4 pt-4 lg:pt-0">
      <p className="m-0 text-muted">That post doesn’t exist.</p>
      <Link className="link-accent" to="/blog">
        Back to the blog
      </Link>
    </main>
  ),
});
