import { Link } from "@tanstack/react-router";

import { hasOwnDescription, projectSlug } from "@/features/projects/project";
import type { Project } from "@/features/projects/project";

interface ProjectRowProps {
  /** Left out where a heading already names the language. */
  readonly hidesLanguages?: boolean;
  readonly project: Project;
}

/** Renders one project as a full-width link.
 * @returns The project's name, description and languages.
 */
export const ProjectRow = ({
  hidesLanguages = false,
  project,
}: ProjectRowProps) => (
  <Link
    className={`row items-baseline ${hidesLanguages ? "" : "sm:grid-cols-[minmax(0,1fr)_auto]"}`}
    params={{ slug: projectSlug(project.name) }}
    to="/projects/$slug"
  >
    <span className="text-name font-semibold wrap-anywhere">
      {project.name}
    </span>
    {!hidesLanguages && (
      <span className="text-small text-muted max-sm:order-last">
        {project.languages.join(", ")}
      </span>
    )}
    {hasOwnDescription(project) && (
      <span className="max-w-prose text-muted">{project.description}</span>
    )}
  </Link>
);
