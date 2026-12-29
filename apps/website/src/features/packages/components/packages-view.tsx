import { PageOpening } from "@/components/page-opening";
import type { NpmPackage, PackagesData } from "@/features/packages/packages";

const PackageRow = ({
  item,
  highestDownloads,
}: {
  readonly item: NpmPackage;
  readonly highestDownloads: number;
}) => (
  <article className="split-row max-md:gap-3">
    <div className="grid max-w-[340px] content-start gap-2.5">
      <p className="m-0 text-section font-bold">
        {item.weeklyDownloads.toLocaleString("en-US")}
        <span className="sr-only"> weekly downloads</span>
      </p>
      <span
        aria-hidden="true"
        className="share-bar h-1.5"
        style={{
          "--share": `${(item.weeklyDownloads / highestDownloads) * 100}%`,
        }}
      />
    </div>
    <div className="grid content-start gap-1">
      <h2 className="m-0 flex flex-wrap items-baseline gap-x-3 text-intro font-semibold">
        <a
          className="wrap-anywhere transition-colors hover:text-accent"
          href={item.npmUrl}
          rel="noreferrer"
          target="_blank"
        >
          {item.name}
        </a>
        <span className="text-base font-normal text-muted">{item.version}</span>
        {item.repositoryUrl !== undefined && (
          <a
            className="text-base font-normal text-muted transition-colors hover:text-text"
            href={item.repositoryUrl}
            rel="noreferrer"
            target="_blank"
          >
            Repository
            <span className="sr-only"> for {item.name}</span>
          </a>
        )}
      </h2>
      <p className="m-0 text-copy wrap-anywhere text-muted">
        {item.description}
      </p>
    </div>
  </article>
);

/**
 * Renders package metadata and the stored snapshot freshness.
 * @returns The packages page content.
 */
export const PackagesView = ({ packages, refreshedAt }: PackagesData) => {
  const refreshedDate = refreshedAt === null ? null : new Date(refreshedAt);

  const lastUpdated =
    refreshedDate !== null && Number.isFinite(refreshedDate.getTime())
      ? refreshedDate.toISOString()
      : null;

  const weeklyDownloads = packages.reduce(
    (total, item) => total + item.weeklyDownloads,
    0
  );

  const highestDownloads = Math.max(
    ...packages.map((item) => item.weeklyDownloads),
    1
  );

  return (
    <main className="page-shell pb-18 md:pb-24">
      <PageOpening
        description="Packages and tools I've published to npm."
        title="npm packages"
      />

      <div className="grid gap-14 md:gap-22">
        {packages.length > 0 ? (
          <>
            <dl className="split-row m-0 max-md:grid-cols-2">
              <div className="flex flex-col-reverse justify-end">
                <dt className="text-copy text-muted">
                  {packages.length === 1 ? "package" : "packages"}
                </dt>
                <dd className="m-0 text-stat font-bold">{packages.length}</dd>
              </div>
              <div className="flex flex-col-reverse justify-end">
                <dt className="text-copy text-muted">weekly downloads</dt>
                <dd className="m-0 text-stat font-bold">
                  {weeklyDownloads.toLocaleString("en-US")}
                </dd>
              </div>
            </dl>
            <ul className="m-0 grid list-none gap-10 p-0">
              {packages.map((item) => (
                <li key={item.name}>
                  <PackageRow highestDownloads={highestDownloads} item={item} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="m-0 text-lead text-muted">
            Package information is temporarily unavailable.
          </p>
        )}
        {lastUpdated !== null && (
          <p className="m-0 text-muted">
            Data last updated{" "}
            <time dateTime={lastUpdated}>
              {lastUpdated.slice(0, 10)} at {lastUpdated.slice(11, 16)} UTC
            </time>
          </p>
        )}
      </div>
    </main>
  );
};
