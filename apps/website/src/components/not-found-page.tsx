import { Link } from "@tanstack/react-router";

import { PageOpening } from "@/components/page-opening";

/**
 * Renders the site's 404 page for unmatched routes and resources.
 * @returns The rendered 404 page.
 */
export const NotFoundPage = () => (
  <main className="grid justify-items-start gap-6 pt-4 lg:pt-0">
    <PageOpening
      description="It doesn’t exist, or it may have moved. Search might still find what you were after."
      title="Page not found"
    />
    <div className="flex flex-wrap gap-3">
      <Link className="button button-primary" to="/">
        Back to home
      </Link>
      <Link className="button button-secondary" to="/projects">
        See projects
      </Link>
    </div>
  </main>
);
