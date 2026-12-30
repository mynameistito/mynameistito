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
export const SiteHeader = () => (
  <header className="site-rail">
    <Link
      className="mr-auto flex items-center gap-2.5 text-name font-semibold lg:mr-0"
      to="/"
    >
      <AvatarTile className="size-9 rounded-control" />
      {profile.name}
    </Link>
    <CommandPalette />
    <nav aria-label="Main" className="-mx-3 hidden lg:block">
      <ul className="m-0 grid list-none gap-0.5 p-0">
        {navigationItems.map((item) => (
          <li key={item.to}>
            <Link
              className="block rounded-lg px-3 py-1.75 text-muted transition-colors duration-120 hover:text-text aria-[current=page]:bg-surface aria-[current=page]:font-medium aria-[current=page]:text-text"
              to={item.to}
            >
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
