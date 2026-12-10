import { ArrowLeft } from "lucide-react";
import { cn } from "../../lib/cn";
import { LINK_CLASS, MUTED_TEXT_CLASS, SECTION_TITLE_CLASS } from "../../styles/uiClasses";
import { countLabel } from "./dashboardUtils";

/**
 * Section title with a record counter ("carregando…" while loading).
 * @param {{ title: React.ReactNode, total?: number, loading?: boolean, countText?: string, onBack?: () => void, backLabel?: string, className?: string }} props
 */
export function SectionHeader({ title, total, loading, countText, onBack, backLabel = "Voltar às pastas", className }) {
  const counter = loading ? "carregando…" : countText ?? (total !== undefined ? countLabel(total) : null);
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-1", className)}>
      <div className="grid min-w-0 gap-1">
        <h2 className={SECTION_TITLE_CLASS}>{title}</h2>
        {onBack ? (
          <button type="button" onClick={onBack} className={cn(LINK_CLASS, "w-fit border-0 bg-transparent p-0 text-sm")}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            {backLabel}
          </button>
        ) : null}
      </div>
      {counter ? <span className={cn(MUTED_TEXT_CLASS, "tabular-nums")} aria-live="polite">{counter}</span> : null}
    </div>
  );
}
