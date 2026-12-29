import { Link } from "@tanstack/react-router";

import { SocialLinks } from "@/features/social/components/social-links";
import { VisitorSummary } from "@/features/visitors/components/tracker";

/** Renders the social links, visitor totals and site links closing each page.
 * @returns The page footer.
 */
export const SiteFooter = () => (
  <footer className="page-shell mt-auto flex flex-wrap items-center justify-between gap-x-8 gap-y-4 pt-6 pb-8 text-muted lg:py-10">
    <SocialLinks />
    <VisitorSummary className="m-0 hidden lg:block" />
    <nav aria-label="Site" className="flex gap-5 lg:gap-8">
      <Link className="transition-colors hover:text-text" to="/links">
        All links
      </Link>
      <Link className="transition-colors hover:text-text" to="/privacy">
        Privacy
      </Link>
    </nav>
  </footer>
);
