import { cn } from "../../lib/cn";
import { focusSection } from "../../lib/focus";
import { useActiveSection } from "../../hooks/useActiveSection";
import { FOCUS_RING } from "../../styles/uiClasses";
import { StepBadge } from "./FormSection";

const STATUS_TEXT = { complete: "concluída", pending: "pendente", error: "com erros" };

/**
 * Section navigator. Desktop: sticky vertical list (place it in a sidebar column).
 * Mobile: compact sticky top bar with horizontal steps and a completion counter.
 * Clicking a step scrolls to the section and focuses its first control.
 * @param {object} props
 * @param {Array<{ id: string, title: string, number?: string|number, status?: "complete"|"pending"|"error" }>} props.sections
 * @param {string} [props.activeId] - defaults to the section in view
 * @param {(id: string) => void} [props.onNavigate]
 * @param {string} [props.className]
 */
export function FormProgress({ sections, activeId, onNavigate, className }) {
  const observed = useActiveSection(sections.map((section) => section.id));
  const current = activeId ?? observed;
  const done = sections.filter((section) => section.status === "complete").length;
  const percent = sections.length ? Math.round((done / sections.length) * 100) : 0;

  return (
    <nav
      aria-label="Etapas do formulário"
      className={cn(
        "sticky top-0 z-20 -mx-4 border-b border-separator bg-sticky px-4 py-2 backdrop-blur-md lg:top-24 lg:mx-0 lg:rounded-lg lg:border lg:bg-surface lg:p-4 lg:shadow-card lg:backdrop-blur-none",
        className,
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold text-secondary-label">
        <span>{done} de {sections.length} etapas concluídas</span>
        <span aria-hidden="true">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Progresso do formulário"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mb-2 h-1 overflow-hidden rounded-full bg-fill lg:mb-3"
      >
        <div className="h-full rounded-full bg-tint transition-[width] duration-300 ease-[var(--ease-standard)]" style={{ width: `${percent}%` }} />
      </div>
      <ol className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] lg:mx-0 lg:grid lg:gap-0.5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {sections.map((section, index) => {
          const isCurrent = section.id === current;
          return (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${section.id}`}
                aria-current={isCurrent ? "step" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  focusSection(section.id);
                  onNavigate?.(section.id);
                }}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] font-semibold text-secondary-label no-underline transition-colors duration-150 hover:bg-fill hover:text-label",
                  isCurrent && "bg-tint-soft text-tint hover:bg-tint-soft hover:text-tint",
                  FOCUS_RING,
                )}
              >
                <StepBadge size="sm" number={section.number ?? String(index + 1).padStart(2, "0")} status={section.status} />
                <span className="max-w-40 truncate lg:max-w-none">{section.title}</span>
                {section.status ? <span className="sr-only">({STATUS_TEXT[section.status]})</span> : null}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
