import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ReactElement } from "react";

/** Names an icon button on hover and keyboard focus.
 * @returns The control with its tooltip.
 */
export const Hint = ({
  children,
  label,
}: {
  readonly children: ReactElement;
  readonly label: string;
}) => (
  <Tooltip delay={300} type="label">
    <TooltipTrigger render={children} />
    <TooltipContent className="tooltip" sideOffset={6}>
      {label}
    </TooltipContent>
  </Tooltip>
);
