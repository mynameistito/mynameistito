/** Renders Tito's head on a small patch of sky.
 * @returns The decorative avatar.
 */
export const AvatarTile = ({ className }: { readonly className: string }) => (
  <span className={`sky block flex-none ${className}`} data-phase="day">
    <img
      alt=""
      className="size-full object-cover"
      height="1194"
      src="/assets/avatar-cutout.webp"
      width="1200"
    />
  </span>
);
