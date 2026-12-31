import { Link } from "@tanstack/react-router";

import { PageOpening } from "@/components/page-opening";
import { usesSections } from "@/features/uses/inventory";

/** Renders the gear and tools that make up Tito's setup.
 * @returns The uses page.
 */
export const UsesPage = () => (
  <main className="grid gap-10">
    <PageOpening
      description="The hardware, software and services I use to build things, run infrastructure and get stuff done."
      title="Uses"
    />
    <nav aria-label="On this page">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {usesSections.map(({ id, title }) => (
          <li key={id}>
            <a
              className="block rounded-control bg-surface px-3 py-2 text-small text-muted transition-colors hover:text-text"
              href={`#${id}`}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
    <div className="grid gap-10">
      {usesSections.map(({ id, items, title }) => (
        <section
          aria-labelledby={`${id}-heading`}
          className="grid scroll-mt-8 gap-3"
          id={id}
          key={id}
        >
          <h2 className="m-0 text-section font-semibold" id={`${id}-heading`}>
            {title}
          </h2>
          <dl className="m-0 divide-y divide-line">
            {items.map(({ detail, href, name }) => (
              <div
                className="grid gap-0.5 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6"
                key={name}
              >
                <dt className="font-medium">
                  {href === undefined ? (
                    name
                  ) : (
                    <a className="link-accent" href={href}>
                      {name}
                    </a>
                  )}
                </dt>
                <dd className="m-0 text-small text-muted">{detail}</dd>
              </div>
            ))}
          </dl>
          {id === "ai" && (
            <Link className="link-accent text-small" to="/ai">
              See my AI usage and models
            </Link>
          )}
        </section>
      ))}
    </div>
    <footer className="grid gap-1 border-t border-line pt-4 text-small text-muted">
      <p className="m-0">
        Last updated <time dateTime="2026-12-31">31 December 2026</time>.
      </p>
      <p className="m-0">
        Inspired by{" "}
        <a className="link-accent" href="https://uses.tech/">
          uses.tech
        </a>
        .
      </p>
    </footer>
  </main>
);
