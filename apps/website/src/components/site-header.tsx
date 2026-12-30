import { Link } from "@tanstack/react-router";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Menu, X } from "lucide-react";
import { useState } from "react";

import { AvatarTile } from "@/components/avatar-tile";
import { navigationItems } from "@/components/site-navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { profile } from "@/domain/profile";
import { CommandPalette } from "@/features/palette/components/command-palette";
import { usePlayground } from "@/features/secrets/components/playground";
import {
  VisitorActivity,
  VisitorSummary,
} from "@/features/visitors/components/tracker";

const menuItems = [{ label: "Home", to: "/" }, ...navigationItems] as const;

const MobileMenu = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogTrigger
        aria-label="Open menu"
        className="icon-button -mr-2.5 lg:hidden"
      >
        <Menu aria-hidden="true" size={20} />
      </DialogTrigger>
      <DialogContent className="menu-sheet">
        <div className="flex h-17 items-center justify-between">
          <DialogTitle className="m-0 text-name font-semibold">
            Menu
          </DialogTitle>
          <DialogClose aria-label="Close menu" className="icon-button -mr-2.5">
            <X aria-hidden="true" size={20} />
          </DialogClose>
        </div>
        <nav aria-label="Main">
          <ul className="m-0 grid list-none p-0 pt-2">
            {menuItems.map((item) => (
              <li key={item.to}>
                <Link
                  activeOptions={{ exact: item.to === "/" }}
                  activeProps={{ className: "text-accent" }}
                  className="block py-2 text-2xl font-semibold"
                  onClick={() => {
                    setIsOpen(false);
                  }}
                  to={item.to}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <VisitorSummary className="mt-6 mb-0 text-small text-muted" />
      </DialogContent>
    </Dialog>
  );
};

/** Renders the site navigation, search and preferences shared by every page.
 * @returns The top bar, which becomes a side rail on large screens.
 */
export const SiteHeader = () => {
  const { state, dispatch } = usePlayground();

  return (
    <header className="site-rail">
      <div className="relative mr-auto lg:mr-0">
        <Link
          className="mr-auto flex items-center gap-2.5 text-name font-semibold lg:mr-0"
          to="/"
        >
          <AvatarTile className="size-9 rounded-control" />
          {profile.name}
          {state.bot && (
            <span className="flex items-center gap-1 text-caption text-muted">
              <img alt="" className="size-5" src="/assets/avatar-cutout.webp" />
              [BOT]
            </span>
          )}
        </Link>
        {state.cloud !== null && (
          <button
            type="button"
            aria-label="Return the rain cloud"
            className="stolen-cloud"
            onClick={() => {
              dispatch({ cloud: null });
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 40 36">
              <path
                fill="var(--cloud-shadow)"
                d="M2 10h6V6h6V2h12v4h5v4h6v8H2z"
              />
              <path fill="var(--glint)" d="M2 10h6V6h6V2h12v4h5v4h6v5H2z" />
              <path
                className="drips"
                stroke="var(--drizzle)"
                strokeWidth="2"
                d="M8 20v5m7 3v5m4-14v6m6 1v6m6-12v5"
              />
            </svg>
          </button>
        )}
      </div>
      <CommandPalette />
      <nav aria-label="Main" className="-mx-3 hidden lg:block">
        <ul className="m-0 grid list-none gap-0.5 p-0">
          {navigationItems.map((item) => (
            <li key={item.to}>
              <Link className="nav-link" to={item.to}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex items-center lg:mt-auto lg:-ml-2.5">
        <ThemeToggle />
        <div className="hidden lg:block">
          <VisitorActivity />
        </div>
      </div>
      <MobileMenu />
    </header>
  );
};
