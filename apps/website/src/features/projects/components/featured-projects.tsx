import { Link } from "@tanstack/react-router";

import { ProjectRow } from "@/features/projects/components/project-row";
import type { Project } from "@/features/projects/project";

interface FeaturedProjectsProps {
  readonly projects: readonly Project[];
  readonly total: number;
}

/** Renders the home page's pinned projects and the link to every project.
 * @returns The featured projects section.
 */
export const FeaturedProjects = ({
  projects,
  total,
}: FeaturedProjectsProps) => (
  <section aria-labelledby="projects-title" className="grid gap-3">
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="m-0 text-section font-semibold" id="projects-title">
        Projects
      </h2>
      <Link className="link-accent" to="/projects">
        {total > 0 ? `See all ${total}` : "See all"}
      </Link>
    </div>
    <ul className="m-0 grid list-none gap-1 p-0">
      {projects.map((project) => (
        <li key={project.name}>
          <ProjectRow project={project} />
        </li>
      ))}
    </ul>
  </section>
);
