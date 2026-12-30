import { PageOpening } from "@/components/page-opening";
import type { NpmPackage, PackagesData } from "@/features/packages/packages";

const PackageRow = ({
  item,
  highestDownloads,
}: {
  readonly item: NpmPackage;
  readonly highestDownloads: number;
}) => (
  <article className="grid gap-x-10 gap-y-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
    <div className="grid content-start gap-0.5">
      <h2 className="m-0 flex flex-wrap items-baseline gap-x-3 text-name font-semibold">
        <a
          className="wrap-anywhere transition-colors hover:text-accent"
          href={item.npmUrl}
          rel="noreferrer"
          target="_blank"
        >
          {item.name}
        </a>
        <span className="text-small font-normal text-muted">
          {item.version}
        </span>
        {item.repositoryUrl !== undefined && (
          <a
            className="text-small font-normal text-muted transition-colors hover:text-text"
            href={item.repositoryUrl}
            rel="noreferrer"
            target="_blank"
          >
            Repository
            <span className="sr-only"> for {item.name}</span>
          </a>
        )}
      </h2>
      <p className="m-0 max-w-prose wrap-anywhere text-muted">
        {item.description}
      </p>
    </div>
    <div className="grid content-start gap-1.5">
      <p className="m-0 text-small tabular-nums">
        {item.weeklyDownloads.toLocaleString("en-US")}{" "}
        <span className="text-muted">a week</span>
      </p>
      <span
        aria-hidden="true"
        className="share-bar"
        style={{
          "--share": `${(item.weeklyDownloads / highestDownloads) * 100}%`,
        }}
      />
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
    <main className="grid gap-10 pt-4 lg:pt-0">
      <PageOpening
        description="Packages and tools I've published to npm."
        title="npm packages"
      />

      {packages.length > 0 ? (
        <>
          <dl className="m-0 flex gap-14">
            <div className="flex flex-col-reverse">
              <dt className="text-small text-muted">
                {packages.length === 1 ? "package" : "packages"}
              </dt>
              <dd className="m-0 text-stat font-semibold">{packages.length}</dd>
            </div>
            <div className="flex flex-col-reverse">
              <dt className="text-small text-muted">weekly downloads</dt>
              <dd className="m-0 text-stat font-semibold">
                {weeklyDownloads.toLocaleString("en-US")}
              </dd>
            </div>
          </dl>
          <ul className="m-0 grid list-none gap-7 p-0">
            {packages.map((item) => (
              <li key={item.name}>
                <PackageRow highestDownloads={highestDownloads} item={item} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="m-0 text-muted">
          Package information is temporarily unavailable.
        </p>
      )}
      {lastUpdated !== null && (
        <p className="m-0 text-small text-muted">
          Data last updated{" "}
          <time dateTime={lastUpdated}>
            {lastUpdated.slice(0, 10)} at {lastUpdated.slice(11, 16)} UTC
          </time>
        </p>
      )}
    </main>
  );
};
