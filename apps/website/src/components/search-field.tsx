import { Input } from "@ui-sdk/react/input";
import { Label } from "@ui-sdk/react/label";
import { Search } from "lucide-react";

interface SearchFieldProps {
  readonly id: string;
  readonly label: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
  readonly value: string;
}

/** Renders a search box with an icon and a label for screen readers.
 * @returns The labelled search input.
 */
export const SearchField = ({
  id,
  label,
  onChange,
  placeholder,
  value,
}: SearchFieldProps) => (
  <div className="relative min-w-0 flex-1">
    <Label className="sr-only" htmlFor={id}>
      {label}
    </Label>
    <Search
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
      size={18}
    />
    <Input
      autoComplete="off"
      className="input pl-10.5"
      id={id}
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
      placeholder={placeholder}
      type="search"
      value={value}
    />
  </div>
);
