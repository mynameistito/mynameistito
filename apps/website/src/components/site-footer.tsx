import { Link } from "@tanstack/react-router";

import { SocialLinks } from "@/features/social/components/social-links";

/** Renders the social and site links.
 * @returns The page footer, which stays in view beside the page on large screens.
 */
export const SiteFooter = () => (
  <footer className="site-footer text-small text-muted">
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
