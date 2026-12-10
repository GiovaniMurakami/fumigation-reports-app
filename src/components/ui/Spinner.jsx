import { cn } from "../../lib/cn";

const SIZE = { sm: "size-3.5 border-2", md: "size-5 border-2", lg: "size-8 border-[3px]" };

/**
 * Circular loading indicator.
 * @param {{ size?: "sm"|"md"|"lg", label?: string, className?: string }} props
 *   `label` renders visually hidden text (role=status); omit when decorative.
 */
export function Spinner({ size = "md", label, className }) {
  return (
    <span role={label ? "status" : undefined} className={cn("inline-flex items-center", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "inline-block animate-spin rounded-full border-current border-r-transparent",
          SIZE[size] ?? SIZE.md,
        )}
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
