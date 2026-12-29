interface PageOpeningProps {
  readonly title: string;
  readonly description: string;
}

/** Renders the large title and summary that open each index page.
 * @returns The page opening.
 */
export const PageOpening = ({ title, description }: PageOpeningProps) => (
  <header className="grid gap-2 pt-8 pb-11 lg:gap-3.5 lg:pt-40 lg:pb-36">
    <h1 className="m-0 text-page-title font-bold">{title}</h1>
    <p className="m-0 max-w-[460px] text-lead text-muted">{description}</p>
  </header>
);
