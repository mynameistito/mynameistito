import { Link } from "@tanstack/react-router";

/**
 * Renders the site's 404 page for unmatched routes and resources.
 * @returns The rendered 404 page.
 */
export const NotFoundPage = () => (
  <main className="page-shell grid justify-items-start gap-6 pt-8 pb-24 lg:pt-20 lg:pb-64">
    <p className="m-0 text-lead text-muted">404</p>
    <h1 className="m-0 text-page-title font-bold">Page not found</h1>
    <p className="m-0 max-w-[460px] text-xl leading-normal text-muted">
      The page you’re looking for doesn’t exist or may have moved.
    </p>
    <form
      action="https://www.google.com/search"
      className="flex w-full max-w-[460px] items-end gap-3"
      method="get"
    >
      <label className="field flex-1" htmlFor="not-found-search">
        Search this site
        <input
          className="field-input"
          id="not-found-search"
          name="q"
          type="search"
        />
      </label>
      <input name="sitesearch" type="hidden" value="mynameistito.com" />
      <button className="button button-primary" type="submit">
        Search
      </button>
    </form>
    <Link className="link-accent" to="/">
      Back to home
    </Link>
  </main>
);
