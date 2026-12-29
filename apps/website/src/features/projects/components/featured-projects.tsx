import { Link } from "@tanstack/react-router";

import { ProjectFeature } from "@/features/projects/components/project-feature";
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
  <section aria-labelledby="projects-title" className="grid gap-9 md:gap-14">
    <h2 className="sr-only" id="projects-title">
      Projects
    </h2>
    <ul className="m-0 grid list-none gap-9 p-0 md:gap-14">
      {projects.map((project) => (
        <li key={project.name}>
          <ProjectFeature project={project} />
        </li>
      ))}
    </ul>
    <Link className="link-accent text-lg md:text-intro" to="/projects">
      {total > 0 ? `All ${total} projects` : "All projects"}
    </Link>
  </section>
);
