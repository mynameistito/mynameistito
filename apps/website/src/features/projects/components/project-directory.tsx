import { Button } from "@ui-sdk/react/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";

import { PageOpening } from "@/components/page-opening";
import { SearchField } from "@/components/search-field";
import { ProjectRow } from "@/features/projects/components/project-row";
import { isProjectVisible } from "@/features/projects/project";
import type { Project } from "@/features/projects/project";
import {
  filterProjects,
  groupByLanguage,
  listLanguages,
} from "@/features/projects/project-filter";

interface ProjectDirectoryProps {
  readonly projects: readonly Project[];
  readonly query: string;
  readonly selectedLanguage: string;
  readonly onQueryChange: (query: string) => void;
  readonly onLanguageChange: (language: string) => void;
  readonly onClearFilters: () => void;
}

const collapsedPhoneCount = 10;

// The select treats an empty value as no choice, so "all" needs a name.
const allLanguages = "all";

const projectCount = (count: number) =>
  `${count} ${count === 1 ? "project" : "projects"}`;

const LanguageSelect = ({
  languages,
  onChange,
  value,
}: {
  readonly languages: readonly string[];
  readonly onChange: (language: string) => void;
  readonly value: string;
}) => {
  const items = [
    { label: "All languages", value: allLanguages },
    ...languages.map((language) => ({ label: language, value: language })),
  ];

  return (
    <Select
      items={items}
      onValueChange={(next) => {
        onChange(next === null || next === allLanguages ? "" : next);
      }}
      value={value === "" ? allLanguages : value}
    >
      <SelectTrigger
        aria-label="Language"
        className="input flex items-center justify-between gap-3 sm:w-52"
        id="project-language"
      >
        <SelectValue />
        <ChevronDown aria-hidden="true" className="text-muted" size={18} />
      </SelectTrigger>
      <SelectContent
        className="popup max-h-80 min-w-(--anchor-width) overflow-y-auto p-1.5"
        sideOffset={6}
      >
        {items.map((item) => (
          <SelectItem className="option" key={item.value} value={item.value}>
            {item.label}
            <SelectItemIndicator>
              <Check aria-hidden="true" className="text-accent" size={16} />
            </SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const OtherProjects = ({
  projects,
  isFiltered,
}: {
  readonly projects: readonly Project[];
  readonly isFiltered: boolean;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const groups = groupByLanguage(projects);
  const collapses = !isExpanded && !isFiltered;

  // Phones cut the list short, counting across language groups.
  const collapsedNames = new Set(
    collapses
      ? groups
          .flatMap((group) => group.projects)
          .slice(collapsedPhoneCount)
          .map((project) => project.name)
      : []
  );

  return (
    <section aria-labelledby="other-title" className="grid gap-10">
      <h2 className="sr-only" id="other-title">
        Other projects, <span>{projectCount(projects.length)}</span>
      </h2>
      {groups.map((group) => (
        <div
          className={`grid gap-2 ${group.projects.every((project) => collapsedNames.has(project.name)) ? "max-md:hidden" : ""}`}
          key={group.language}
        >
          <h3 className="m-0 flex items-baseline gap-2.5 text-section font-semibold">
            {group.language}
            <span className="text-small font-normal tracking-normal text-muted">
              {projectCount(group.projects.length)}
            </span>
          </h3>
          <ul className="m-0 grid list-none gap-x-10 p-0 md:grid-cols-2">
            {group.projects.map((project) => (
              <li
                className={
                  collapsedNames.has(project.name) ? "max-md:hidden" : undefined
                }
                key={project.name}
              >
                <ProjectRow hidesLanguages project={project} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      {collapsedNames.size > 0 && (
        <Button
          className="button button-secondary md:hidden"
          onClick={() => {
            setIsExpanded(true);
          }}
          type="button"
        >
          Show {collapsedNames.size} more
        </Button>
      )}
    </section>
  );
};

/**
 * Renders project discovery controls and results for the supplied filter state.
 *
 * @param props - Projects, current filters, and filter update callbacks.
 * @returns The project directory and its filtered results.
 */
export const ProjectDirectory = ({
  projects,
  query,
  selectedLanguage,
  onQueryChange,
  onLanguageChange,
  onClearFilters,
}: ProjectDirectoryProps) => {
  const visibleProjects = projects.filter(isProjectVisible);

  const filteredProjects = filterProjects(
    visibleProjects,
    query,
    selectedLanguage
  );

  const featuredProjects = filteredProjects.filter(
    (project) => project.featured
  );

  const otherProjects = filteredProjects.filter((project) => !project.featured);

  return (
    <main className="grid gap-10 pt-4 lg:pt-0">
      <div className="grid gap-6">
        <PageOpening
          description="Things I've built and shipped."
          title="Projects"
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchField
            id="project-search"
            label="Search projects"
            onChange={onQueryChange}
            placeholder="Search by name or description"
            value={query}
          />
          <LanguageSelect
            languages={listLanguages(visibleProjects)}
            onChange={onLanguageChange}
            value={selectedLanguage}
          />
        </div>
      </div>

      {visibleProjects.length === 0 && (
        <output className="m-0 block text-muted">
          No projects to show right now.
        </output>
      )}

      {visibleProjects.length > 0 && filteredProjects.length === 0 && (
        <div className="grid gap-2">
          <output className="m-0 block text-muted">
            No projects match the current filters.
          </output>
          <Button
            className="link-accent"
            onClick={onClearFilters}
            type="button"
          >
            Clear filters
          </Button>
        </div>
      )}

      {featuredProjects.length > 0 && (
        <section aria-labelledby="featured-title" className="grid gap-2">
          <h2 className="m-0 text-section font-semibold" id="featured-title">
            Featured projects
          </h2>
          <ul className="m-0 grid list-none gap-1 p-0">
            {featuredProjects.map((project) => (
              <li key={project.name}>
                <ProjectRow project={project} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {otherProjects.length > 0 && (
        <OtherProjects
          isFiltered={query.trim().length > 0 || selectedLanguage.length > 0}
          projects={otherProjects}
        />
      )}
    </main>
  );
};
