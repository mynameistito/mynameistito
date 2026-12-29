import { profile } from "@/domain/profile";

/** Renders Tito's current roles.
 * @returns The work history.
 */
export const ExperienceSection = () => (
  <section aria-labelledby="experience-title">
    <h2 className="sr-only" id="experience-title">
      Experience
    </h2>
    <ul className="m-0 grid list-none gap-9 p-0 md:grid-cols-2 md:gap-16">
      {profile.experience.map((role) => (
        <li className="grid content-start gap-4.5" key={role.company}>
          <div
            className={`experience-logo-container experience-logo-container--${role.logoBackground} grid size-16 place-items-center rounded-xl`}
          >
            {role.logoLight === role.logo ? (
              <img
                alt=""
                className="size-[41px] object-contain"
                height="41"
                loading="lazy"
                src={role.logo}
                width="41"
              />
            ) : (
              <>
                <img
                  alt=""
                  className="experience-logo-dark size-[41px] object-contain"
                  height="41"
                  loading="lazy"
                  src={role.logo}
                  width="41"
                />
                <img
                  alt=""
                  className="experience-logo-light size-[41px] object-contain"
                  height="41"
                  loading="lazy"
                  src={role.logoLight}
                  width="41"
                />
              </>
            )}
          </div>
          <div className="grid gap-1 text-copy">
            <h3 className="m-0 text-entry font-bold">
              <a
                className="transition-colors hover:text-accent"
                href={role.href}
                rel="noreferrer"
                target="_blank"
              >
                {role.company}
              </a>
            </h3>
            <p className="m-0">
              {role.title}
              {"aside" in role && ` ${role.aside}`}, {role.period}
            </p>
            {role.highlights.map((highlight) => (
              <p className="m-0 text-muted" key={highlight}>
                {highlight}
              </p>
            ))}
          </div>
        </li>
      ))}
    </ul>
  </section>
);
