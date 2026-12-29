/** GitHub repository metadata displayed as a portfolio project. */
export interface Project {
  readonly name: string;
  readonly description: string;
  readonly languages: readonly string[];
  readonly image: string;
  readonly detailImage?: string;
  /** Whether this project should render a local detail page. */
  readonly hasDetailPage?: boolean;
  /** Whether the project appears on the /projects page; defaults to `true`. */
  readonly showInProjects?: boolean;
  readonly previewImage?: string;
  readonly archived: boolean;
  readonly featured: boolean;
  readonly source: string;
  readonly demo?: string;
  readonly readme?: string;
}

/**
 * Determines whether a project should appear in project listings.
 *
 * @param project - Project archive and listing settings.
 * @returns Whether the project should appear in project listings.
 */
export const isProjectVisible = (
  project: Pick<Project, "archived" | "showInProjects">
) => project.showInProjects ?? !project.archived;

/** Returns a stable URL-safe route segment for a project.
 * @param name - The GitHub repository name.
 * @returns The URL-safe project route segment.
 */
export const projectSlug = (name: string) =>
  name.toLowerCase().replaceAll(" ", "-").replaceAll(".", "-");

/** Describes a repository that has no description on GitHub.
 * @param name - The GitHub repository name.
 * @returns The stand-in description used for metadata.
 */
export const fallbackDescription = (name: string) => `${name} on GitHub.`;

/** Determines whether a project has a description worth listing.
 * @param project - The project's name and description.
 * @returns Whether the description came from GitHub.
 */
export const hasOwnDescription = ({
  name,
  description,
}: Pick<Project, "description" | "name">) =>
  description !== fallbackDescription(name);
