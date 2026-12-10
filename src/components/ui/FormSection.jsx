import { Check } from "lucide-react";
import { cn } from "../../lib/cn";
import { MUTED_TEXT_CLASS, SECTION_CLASS, SECTION_TITLE_CLASS } from "../../styles/uiClasses";

const STATUS_LABEL = { complete: "Concluída", pending: "Pendente", error: "Com erros" };

/** Circular step badge shared by FormSection and FormProgress. */
export function StepBadge({ number, status, size = "md" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-extrabold transition-colors duration-200",
        size === "sm" ? "size-6 text-[10px]" : "size-9 text-[11px]",
        status === "complete" && "bg-tint text-on-tint",
        status === "error" && "bg-danger-soft text-danger ring-1 ring-danger/40",
        (!status || status === "pending") && "bg-tint-soft text-tint",
      )}
    >
      {status === "complete" ? <Check className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={3} /> : number}
    </span>
  );
}

/**
 * Numbered form section. `id` is the anchor used by FormProgress/ErrorSummary.
 * @param {object} props
 * @param {string} props.id
 * @param {string|number} [props.number] - e.g. "01"
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {"complete"|"pending"|"error"} [props.status]
 * @param {React.ReactNode} [props.aside] - right side of the header (actions)
 * @param {string} [props.className]
 * @param {React.ReactNode} props.children
 */
export function FormSection({ id, number, title, description, status, aside, className, children }) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-status={status}
      className={cn(SECTION_CLASS, "scroll-mt-28 animate-slide-up motion-reduce:animate-none sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-x-4", className)}
    >
      {number !== undefined ? (
        <div className="sm:pt-0.5">
          <StepBadge number={number} status={status} />
        </div>
      ) : null}
      <div className={cn("grid min-w-0 gap-5", number === undefined && "sm:col-span-2")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <h2 id={headingId} data-section-heading="" className={cn(SECTION_TITLE_CLASS, "outline-none")}>
              {title}
              {status ? <span className="sr-only"> — {STATUS_LABEL[status]}</span> : null}
            </h2>
            {description ? <p className={MUTED_TEXT_CLASS}>{description}</p> : null}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}
