import { cn } from "../../lib/cn";

/**
 * Empty/zero-data placeholder.
 * @param {object} props
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.icon]
 * @param {React.ReactNode} [props.action] - e.g. <Button>
 * @param {"default"|"compact"} [props.size="default"]
 * @param {string} [props.className]
 */
export function EmptyState({ title, description, icon, action, size = "default", className }) {
  return (
    <div
      className={cn(
        "grid animate-fade-in place-items-center gap-2 rounded-lg border border-dashed border-line bg-surface text-center motion-reduce:animate-none",
        size === "compact" ? "min-h-32 p-5" : "min-h-56 p-8",
        className,
      )}
    >
      {icon ? <div aria-hidden="true" className="mb-1 grid size-12 place-items-center rounded-full bg-tint-soft text-tint">{icon}</div> : null}
      <p className="font-display text-lg font-semibold text-label">{title}</p>
      {description ? <p className="max-w-md text-sm text-secondary-label">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
