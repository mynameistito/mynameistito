const transparentPixel =
  "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** Renders Tito's oversized avatar, skipping the download on phones where it is hidden.
 * @returns The decorative avatar image.
 */
export const AvatarFigure = () => (
  <picture className="avatar-figure">
    <source media="(max-width: 767.98px)" srcSet={transparentPixel} />
    <img
      alt=""
      className="block h-auto w-full"
      fetchPriority="high"
      height="1194"
      src="/assets/avatar-cutout.webp"
      width="1200"
    />
  </picture>
);
