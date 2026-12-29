import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import { SiteControls } from "@/components/site-controls";
import { profile } from "@/domain/profile";
import {
  VisitorActivity,
  VisitorSummary,
} from "@/features/visitors/components/tracker";

const navigationItems = [
  { label: "Projects", to: "/projects" },
  { label: "Open source", to: "/open-source" },
  { label: "Packages", to: "/packages" },
  { label: "AI usage", to: "/ai" },
  { label: "Blog", to: "/blog" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
] as const;

interface NavigationLinksProps {
  readonly className: string;
  readonly linkClassName: string;
  readonly onNavigate?: () => void;
}

const NavigationLinks = ({
  className,
  linkClassName,
  onNavigate,
}: NavigationLinksProps) => (
  <ul className={`m-0 list-none p-0 ${className}`}>
    {navigationItems.map((item) => (
      <li key={item.to}>
        <Link
          activeProps={{ className: "text-accent" }}
          className={`block py-2 transition-colors hover:text-accent ${linkClassName}`}
          onClick={onNavigate}
          to={item.to}
        >
          {item.label}
        </Link>
      </li>
    ))}
  </ul>
);

/** Renders the site navigation and preference controls shared by every page.
 * @returns The page header.
 */
export const SiteHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <header className="relative z-20">
      <div className="page-shell flex h-[70px] items-center justify-between gap-6 lg:h-[86px]">
        <Link className="text-xl font-bold" onClick={closeMenu} to="/">
          {profile.name}
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavigationLinks
            className="flex items-center gap-6 xl:gap-8"
            linkClassName="font-medium"
          />
        </nav>
        <div className="flex items-center gap-1 lg:-mr-2 lg:gap-0">
          <div className="hidden lg:block">
            <VisitorActivity />
          </div>
          <SiteControls />
          <button
            aria-controls="mobile-navigation"
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            className="-mr-2.5 grid size-10 place-items-center lg:hidden"
            onClick={() => {
              setIsMenuOpen((open) => !open);
            }}
            type="button"
          >
            {isMenuOpen ? (
              <X aria-hidden="true" size={20} />
            ) : (
              <Menu aria-hidden="true" size={20} />
            )}
          </button>
        </div>
      </div>
      {isMenuOpen && (
        <nav
          aria-label="Main"
          className="page-shell absolute inset-x-0 top-full min-h-[calc(100dvh-70px)] bg-page pt-2 pb-8 lg:hidden"
          id="mobile-navigation"
        >
          <NavigationLinks
            className="grid gap-1"
            linkClassName="text-entry font-bold"
            onNavigate={closeMenu}
          />
          <VisitorSummary className="mt-4 mb-0 text-muted" />
        </nav>
      )}
    </header>
  );
};
