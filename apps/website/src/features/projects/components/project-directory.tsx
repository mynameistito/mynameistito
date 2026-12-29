import { Link } from "@tanstack/react-router";
import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";

import { PageOpening } from "@/components/page-opening";
import { ProjectFeature } from "@/features/projects/components/project-feature";
import {
  hasOwnDescription,
  isProjectVisible,
  projectSlug,
} from "@/features/projects/project";
import type { Project } from "@/features/projects/project";
import {
  filterProjects,
  groupByLanguage,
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

const projectCount = (count: number) =>
  `${count} ${count === 1 ? "project" : "projects"}`;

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

  // Phones show one flat list, so the cut-off counts across language groups.
  const collapsedNames = new Set(
    collapses
      ? groups
          .flatMap((group) => group.projects)
          .slice(collapsedPhoneCount)
          .map((project) => project.name)
      : []
  );

  return (
    <section aria-labelledby="other-title" className="grid gap-5.5 md:gap-22">
      <h2 className="m-0 font-normal text-muted md:sr-only" id="other-title">
        Other projects, <span>{projectCount(projects.length)}</span>
      </h2>
      {groups.map((group) => (
        <div
          className={`split-row ${group.projects.every((project) => collapsedNames.has(project.name)) ? "max-md:hidden" : ""}`}
          key={group.language}
        >
          <div className="hidden content-start gap-2.5 md:grid">
            <h3 className="m-0 text-section font-bold">{group.language}</h3>
            <p className="m-0 text-muted">
              {projectCount(group.projects.length)}
            </p>
          </div>
          <ul className="m-0 grid list-none gap-x-12 gap-y-5.5 p-0 md:gap-y-7 lg:grid-cols-2">
            {group.projects.map((project) => (
              <li
                className={
                  collapsedNames.has(project.name) ? "max-md:hidden" : undefined
                }
                key={project.name}
              >
                <Link
                  className="group grid gap-1"
                  params={{ slug: projectSlug(project.name) }}
                  to="/projects/$slug"
                >
                  <span className="text-name font-semibold wrap-anywhere transition-colors group-hover:text-accent">
                    {project.name}
                  </span>
                  {hasOwnDescription(project) && (
                    <span className="text-muted">{project.description}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {collapsedNames.size > 0 && (
        <button
          className="link-accent md:hidden"
          onClick={() => {
            setIsExpanded(true);
          }}
          type="button"
        >
          Show {collapsedNames.size} more
        </button>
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

  const languages = [
    ...new Set(visibleProjects.flatMap((project) => project.languages)),
  ].toSorted((left, right) => left.localeCompare(right));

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
    <main className="page-shell pb-18 md:pb-28">
      <PageOpening
        description="Things I've built and shipped."
        title="Projects"
      />

      <div className="grid gap-11 md:gap-22">
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          <label className="field" htmlFor="project-search">
            Search projects
            <input
              autoComplete="off"
              className="field-input field-input-with-icon"
              id="project-search"
              onChange={(event) => {
                onQueryChange(event.currentTarget.value);
              }}
              placeholder="Name or description"
              type="search"
              value={query}
            />
            <Search aria-hidden="true" className="field-icon" size={18} />
          </label>
          <label className="field" htmlFor="project-language">
            Language
            <select
              className="field-input field-input-with-icon"
              id="project-language"
              onChange={(event) => {
                onLanguageChange(event.currentTarget.value);
              }}
              value={selectedLanguage}
            >
              <option value="">All languages</option>
              {languages.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" className="field-icon" size={18} />
          </label>
        </div>

        {filteredProjects.length === 0 && (
          <div className="grid gap-3">
            <output className="m-0 block text-lead text-muted">
              No projects match the current filters.
            </output>
            <button
              className="link-accent"
              onClick={onClearFilters}
              type="button"
            >
              Clear filters
            </button>
          </div>
        )}

        {featuredProjects.length > 0 && (
          <section aria-labelledby="featured-title" className="grid gap-4">
            <h2 className="m-0 font-normal text-muted" id="featured-title">
              Featured projects
            </h2>
            <ul className="m-0 grid list-none gap-9 p-0 md:gap-14">
              {featuredProjects.map((project) => (
                <li key={project.name}>
                  <ProjectFeature project={project} />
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
      </div>
    </main>
  );
};
