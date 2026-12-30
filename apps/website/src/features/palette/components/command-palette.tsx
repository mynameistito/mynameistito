import { Link, useNavigate } from "@tanstack/react-router";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Search } from "lucide-react";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { navigationItems } from "@/components/site-navigation";
import type { BlogPost } from "@/features/blog/posts";
import type { NpmPackage } from "@/features/packages/package";
import { isProjectVisible, projectSlug } from "@/features/projects/project";
import type { Project } from "@/features/projects/project";
import { usePlayground } from "@/features/secrets/components/playground";
import { secretResult } from "@/features/secrets/components/secret-results";
import { commands, isCommand } from "@/features/secrets/playground";
import { getPackages } from "@/server/functions/packages";
import { getProjects } from "@/server/functions/projects";

interface SearchIndex {
  readonly packages: readonly NpmPackage[];
  readonly posts: readonly BlogPost[];
  readonly projects: readonly Project[];
}

const unlock = "sv_cheats 1";

const pages = [
  { label: "Home", to: "/" },
  ...navigationItems,
  { label: "All links", to: "/links" },
  { label: "Privacy", to: "/privacy" },
] as const;

/** Loads everything the palette searches. Sources that fail come back empty.
 * @returns The searchable projects, packages and posts.
 */
const loadSearchIndex = async (): Promise<SearchIndex> => {
  const [projects, packages, blog] = await Promise.allSettled([
    getProjects(),
    getPackages(),
    import("@/features/blog/posts"),
  ]);

  return {
    packages: packages.status === "fulfilled" ? packages.value.packages : [],
    posts: blog.status === "fulfilled" ? blog.value.blogPosts : [],
    projects:
      projects.status === "fulfilled"
        ? projects.value.filter(isProjectVisible)
        : [],
  };
};

const ExternalLink = ({ children, ...props }: ComponentProps<"a">) => (
  <a {...props} rel="noreferrer" target="_blank">
    {children}
  </a>
);

const PaletteGroup = ({
  children,
  label,
}: {
  readonly children: ReactNode;
  readonly label: string;
}) => (
  <CommandGroup>
    <CommandGroupLabel className="px-2.5 pt-3 pb-1 text-caption text-muted">
      {label}
    </CommandGroupLabel>
    {children}
  </CommandGroup>
);

const PaletteItemContent = ({
  detail,
  label,
}: {
  readonly detail?: string;
  readonly label: string;
}) => (
  <>
    <span className="truncate">{label}</span>
    {detail !== undefined && (
      <span className="flex-none text-small text-muted">{detail}</span>
    )}
  </>
);

/** Renders the site search, opened from the header or with Ctrl or Cmd K.
 * @returns The search trigger and its dialog.
 */
export const CommandPalette = () => {
  const { state, dispatch } = usePlayground();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const extra = secretResult(search);
  const [isOpen, setIsOpen] = useState(false);
  const [index, setIndex] = useState<SearchIndex | null>(null);

  const load = async () => {
    const loaded = await loadSearchIndex();

    setIndex((current) => ({
      packages:
        loaded.packages.length > 0
          ? loaded.packages
          : (current?.packages ?? []),
      posts: loaded.posts,
      projects:
        loaded.projects.length > 0
          ? loaded.projects
          : (current?.projects ?? []),
    }));
  };

  const changeOpen = (open: boolean) => {
    setIsOpen(open);

    if (!open) {
      setQuery("");
    }

    // The loaders return empty lists on failure, so try those again.
    const isIncomplete =
      index === null ||
      index.packages.length === 0 ||
      index.projects.length === 0;

    if (open && isIncomplete) {
      void load();
    }
  };

  const run = (value: string) => {
    if (value === unlock) {
      dispatch(unlock);
      setQuery("");

      return;
    }

    if (isCommand(value) && state.unlocked) {
      dispatch(value);

      if (value !== "disconnect") {
        void navigate({ to: "/" });
      }
    }

    changeOpen(false);
  };

  return (
    <Dialog onOpenChange={changeOpen} open={isOpen}>
      <DialogTrigger
        aria-label="Search the site"
        className="palette-trigger"
        shortcut="mod+k"
      >
        <Search aria-hidden="true" size={18} />
        <span className="palette-trigger-label">Search</span>
        <DialogShortcut className="palette-trigger-label ml-auto font-sans text-caption" />
      </DialogTrigger>
      <DialogBackdrop className="backdrop" />
      <DialogContent className="popup palette">
        <DialogTitle className="sr-only">Search the site</DialogTitle>
        <Command
          filter="contains"
          onAction={run}
          query={query}
          onQueryChange={setQuery}
        >
          <div className="flex items-center gap-3 border-b border-line px-4.5">
            <Search
              aria-hidden="true"
              className="flex-none text-muted"
              size={18}
            />
            <CommandInput
              aria-label="Search pages, projects, packages and posts"
              className="h-13 w-full min-w-0 bg-transparent outline-none placeholder:text-muted"
              placeholder="Pages, projects, packages, posts"
            />
          </div>
          {extra}
          {!extra && (
            <CommandEmpty className="text-muted data-empty:px-4.5 data-empty:py-6">
              {index === null
                ? "Still loading results."
                : "Nothing matches that."}
            </CommandEmpty>
          )}
          <CommandList className="palette-list">
            {search === unlock && (
              <CommandItem
                className="option font-mono"
                label={unlock}
                value={unlock}
              >
                sv_cheats 1 · Enable console
              </CommandItem>
            )}
            {state.unlocked && (
              <PaletteGroup label="Console">
                {Object.entries(commands).map(([command, detail]) => (
                  <CommandItem
                    className="option flex-wrap font-mono text-small"
                    key={command}
                    label={command}
                    value={command}
                  >
                    <PaletteItemContent label={command} detail={detail} />
                  </CommandItem>
                ))}
              </PaletteGroup>
            )}
            <PaletteGroup label="Pages">
              {pages.map((page) => (
                <CommandItem
                  className="option"
                  key={page.to}
                  label={page.label}
                  render={<Link to={page.to} />}
                  value={`page:${page.to}`}
                >
                  <PaletteItemContent label={page.label} />
                </CommandItem>
              ))}
            </PaletteGroup>
            {index !== null && index.projects.length > 0 && (
              <PaletteGroup label="Projects">
                {index.projects.map((project) => (
                  <CommandItem
                    className="option"
                    key={project.name}
                    keywords={[...project.languages]}
                    label={project.name}
                    render={
                      <Link
                        params={{ slug: projectSlug(project.name) }}
                        to="/projects/$slug"
                      />
                    }
                    value={`project:${project.name}`}
                  >
                    <PaletteItemContent
                      detail={project.languages[0]}
                      label={project.name}
                    />
                  </CommandItem>
                ))}
              </PaletteGroup>
            )}
            {index !== null && index.packages.length > 0 && (
              <PaletteGroup label="npm packages">
                {index.packages.map((item) => (
                  <CommandItem
                    className="option"
                    key={item.name}
                    label={item.name}
                    render={<ExternalLink href={item.npmUrl} />}
                    value={`package:${item.name}`}
                  >
                    <PaletteItemContent
                      detail={item.version}
                      label={item.name}
                    />
                  </CommandItem>
                ))}
              </PaletteGroup>
            )}
            {index !== null && index.posts.length > 0 && (
              <PaletteGroup label="Blog">
                {index.posts.map((post) => (
                  <CommandItem
                    className="option"
                    key={post.slug}
                    label={post.title}
                    render={
                      <Link params={{ slug: post.slug }} to="/blog/$slug" />
                    }
                    value={`post:${post.slug}`}
                  >
                    <PaletteItemContent label={post.title} />
                  </CommandItem>
                ))}
              </PaletteGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
};
