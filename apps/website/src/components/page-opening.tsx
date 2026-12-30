interface PageOpeningProps {
  readonly title: string;
  readonly description: string;
}

/** Renders the title and summary that open each index page.
 * @returns The page opening.
 */
export const PageOpening = ({ title, description }: PageOpeningProps) => (
  <header className="grid gap-2">
    <h1 className="m-0 text-title font-semibold">{title}</h1>
    <p className="m-0 max-w-prose text-muted">{description}</p>
  </header>
);
