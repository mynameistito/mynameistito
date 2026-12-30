import type { Project } from "@/features/projects/project";

/**
 * Narrows visible projects by name, description, and language without reordering.
 *
 * @param projects - Projects already allowed in the directory.
 * @param query - Case-insensitive text to find in names or descriptions.
 * @param selectedLanguage - Optional case-insensitive language name.
 * @returns Matching projects in their original order.
 */
export const filterProjects = (
  projects: readonly Project[],
  query: string,
  selectedLanguage?: string
) => {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedLanguage = selectedLanguage?.toLowerCase() ?? "";

  return projects.filter(
    (project) =>
      (project.name.toLowerCase().includes(normalizedQuery) ||
        project.description.toLowerCase().includes(normalizedQuery)) &&
      (normalizedLanguage === "" ||
        project.languages.some(
          (language) => language.toLowerCase() === normalizedLanguage
        ))
  );
};

/**
 * Lists every language used by the supplied projects.
 *
 * @param projects - Projects already allowed in the directory.
 * @returns Unique language names in alphabetical order.
 */
export const listLanguages = (projects: readonly Project[]) =>
  [...new Set(projects.flatMap((project) => project.languages))].toSorted(
    (left, right) => left.localeCompare(right)
  );

const otherLanguage = "Other";

/** Projects sharing a primary language. */
interface LanguageGroup {
  readonly language: string;
  readonly projects: readonly Project[];
}

/**
 * Groups projects by primary language, largest group first and unlabelled ones last.
 *
 * @param projects - Projects in display order.
 * @returns Language groups that keep their projects' original order.
 */
export const groupByLanguage = (
  projects: readonly Project[]
): readonly LanguageGroup[] =>
  [...Map.groupBy(projects, (project) => project.languages[0] ?? otherLanguage)]
    .map(([language, items]) => ({ language, projects: items }))
    .toSorted(
      (left, right) =>
        Number(left.language === otherLanguage) -
          Number(right.language === otherLanguage) ||
        right.projects.length - left.projects.length
    );
