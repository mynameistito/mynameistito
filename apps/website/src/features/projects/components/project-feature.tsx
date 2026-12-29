import { Link } from "@tanstack/react-router";

import { hasOwnDescription, projectSlug } from "@/features/projects/project";
import type { Project } from "@/features/projects/project";

/** Renders one pinned project at display size beside its details.
 * @returns The project link and details.
 */
export const ProjectFeature = ({ project }: { readonly project: Project }) => (
  <article className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,36.5%)] md:gap-16">
    <h3 className="m-0 text-project font-bold wrap-anywhere">
      <Link
        className="transition-colors hover:text-accent"
        params={{ slug: projectSlug(project.name) }}
        to="/projects/$slug"
      >
        {project.name}
      </Link>
    </h3>
    <div className="grid content-start gap-1 text-lead md:gap-2 md:pt-2">
      {hasOwnDescription(project) && (
        <p className="m-0 text-muted">{project.description}</p>
      )}
      <p className="m-0">{project.languages.join(", ")}</p>
    </div>
  </article>
);
