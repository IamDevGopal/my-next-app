import { Loader2, Search } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import { Button } from "./button";

type SearchButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "children" | "aria-label" | "title" | "className"
> & {
  label?: string;
  loading?: boolean;
};

export function SearchButton({
  label = "Search",
  loading = false,
  disabled,
  type = "submit",
  ...props
}: SearchButtonProps) {
  return (
    <Button
      {...props}
      type={type}
      variant="primary"
      disabled={disabled || loading}
      aria-label={label}
      aria-busy={loading}
      title={label}
      className="size-[var(--search-control-height)] min-h-[var(--search-control-height)] p-0!"
    >
      {loading ? (
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <Search aria-hidden="true" className="size-4" />
      )}
    </Button>
  );
}
