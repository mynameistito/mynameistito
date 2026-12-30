import { profile } from "@/domain/profile";

type Role = (typeof profile.experience)[number];

const RoleLogo = ({ role }: { readonly role: Role }) => {
  const logos =
    role.logoLight === role.logo
      ? [{ className: "", src: role.logo }]
      : [
          { className: "experience-logo-dark", src: role.logo },
          { className: "experience-logo-light", src: role.logoLight },
        ];

  return (
    <div
      className={`experience-logo-container experience-logo-container--${role.logoBackground} grid size-12 flex-none place-items-center rounded-control`}
    >
      {logos.map((logo) => (
        <img
          alt=""
          className={`size-7.5 object-contain ${logo.className}`}
          height="30"
          key={logo.src}
          loading="lazy"
          src={logo.src}
          width="30"
        />
      ))}
    </div>
  );
};

/** Renders Tito's current roles.
 * @returns The work history.
 */
export const ExperienceSection = () => (
  <section aria-labelledby="experience-title" className="grid gap-5">
    <h2 className="m-0 text-section font-semibold" id="experience-title">
      Work
    </h2>
    <ul className="m-0 grid list-none gap-8 p-0 md:grid-cols-2 md:gap-10">
      {profile.experience.map((role) => (
        <li className="flex gap-4" key={role.company}>
          <RoleLogo role={role} />
          <div className="grid gap-1">
            <h3 className="m-0 text-name font-semibold">
              <a
                className="transition-colors hover:text-accent"
                href={role.href}
                rel="noreferrer"
                target="_blank"
              >
                {role.company}
              </a>
            </h3>
            <p className="m-0 text-small">
              {role.title}
              {"aside" in role && ` ${role.aside}`}, {role.period}
            </p>
            {role.highlights.map((highlight) => (
              <p className="m-0 text-small text-muted" key={highlight}>
                {highlight}
              </p>
            ))}
          </div>
        </li>
      ))}
    </ul>
  </section>
);
