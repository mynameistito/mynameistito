import { SocialLinks } from "@/features/social/components/social-links";

/** Renders the social links.
 * @returns The page footer, which stays in view beside the page on large screens.
 */
export const SiteFooter = () => (
  <footer className="site-footer text-small text-muted">
    <SocialLinks />
  </footer>
);
