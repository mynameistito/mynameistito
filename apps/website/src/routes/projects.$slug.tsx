import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { ProjectRow } from "@/features/projects/components/project-row";
import { isProjectVisible, projectSlug } from "@/features/projects/project";
import { socialMeta } from "@/features/social/meta";
import { getProjects } from "@/server/functions/projects";

const ProjectPage = () => {
  const { slug } = Route.useParams();
  const projects = Route.useLoaderData();
  const project = projects.find((item) => projectSlug(item.name) === slug);

  if (!project) {
    throw Object.assign(new Error("Project not found."), notFound());
  }

  return (
    <main className="pt-4 lg:pt-0">
      <article className="grid gap-12">
        <header className="grid gap-4">
          <h1 className="m-0 text-hero font-semibold wrap-anywhere">
            {project.name}
          </h1>
          <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-6">
            <p className="m-0 max-w-prose flex-1 basis-72 text-name text-muted">
              {project.description}
            </p>
            <nav aria-label="Project links" className="flex flex-wrap gap-3">
              {project.demo !== undefined && project.demo.length > 0 && (
                <a
                  className="button button-primary"
                  href={project.demo}
                  rel="noreferrer"
                  target="_blank"
                >
                  View live project
                </a>
              )}
              <a
                className="button button-secondary"
                href={project.source}
                rel="noreferrer"
                target="_blank"
              >
                View source
              </a>
            </nav>
          </div>
        </header>

        {project.detailImage !== undefined &&
          project.detailImage.length > 0 && (
            <img
              alt={`${project.name} project preview`}
              className="aspect-[2/1] h-auto w-full rounded-3xl bg-surface object-cover"
              height="656"
              src={project.detailImage}
              width="1312"
            />
          )}

        <section aria-labelledby="about-project-title" className="grid gap-2">
          <h2
            className="m-0 text-section font-semibold"
            id="about-project-title"
          >
            About this project
          </h2>
          <p className="m-0 max-w-prose">
            This project is pinned on my GitHub profile. Its description,
            languages, preview, and links are kept in sync from GitHub.
          </p>
          <p className="m-0 text-small text-muted">
            {["GitHub project", ...project.languages].join(", ")}
          </p>
        </section>

        <section aria-labelledby="more-projects-title" className="grid gap-2">
          <h2
            className="m-0 text-section font-semibold"
            id="more-projects-title"
          >
            More projects
          </h2>
          <ul className="m-0 grid list-none gap-1 p-0">
            {projects
              .filter(
                (item) => item.name !== project.name && isProjectVisible(item)
              )
              .slice(0, 3)
              .map((item) => (
                <li key={item.name}>
                  <ProjectRow project={item} />
                </li>
              ))}
          </ul>
        </section>
      </article>
    </main>
  );
};

export const Route = createFileRoute("/projects/$slug")({
  loader: async ({ params }) => {
    const projects = await getProjects();

    const project = projects.find(
      (item) => projectSlug(item.name) === params.slug
    );

    if (!project) {
      throw Object.assign(new Error("Project not found."), notFound());
    }

    if (project.hasDetailPage !== true) {
      redirect({ href: project.source, throw: true });
    }

    return projects;
  },
  component: ProjectPage,
  head: ({ params, loaderData }) => {
    const project = loaderData?.find(
      (item) => projectSlug(item.name) === params.slug
    );

    const title = `${project?.name ?? params.slug.replaceAll("-", " ")} | Tito`;
    const description = project?.description ?? "A project built by Tito.";

    return {
      meta: [
        { title },
        { content: description, name: "description" },
        ...socialMeta(title, description),
      ],
    };
  },
});
