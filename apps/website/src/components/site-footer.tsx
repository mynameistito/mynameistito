import { Link } from "@tanstack/react-router";

import { SocialLinks } from "@/features/social/components/social-links";

/** Renders the social and site links closing each page.
 * @returns The page footer.
 */
export const SiteFooter = () => (
  <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pt-20 pb-8 text-small text-muted">
    <SocialLinks />
    <nav aria-label="Site" className="flex gap-5">
      <Link className="transition-colors hover:text-text" to="/links">
        All links
      </Link>
      <Link className="transition-colors hover:text-text" to="/privacy">
        Privacy
      </Link>
    </nav>
  </footer>
);
