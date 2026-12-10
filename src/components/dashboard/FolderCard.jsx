import { Folder } from "lucide-react";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { formatDate } from "../../utils/formatters";

/**
 * Control-type folder (cover image, count, latest date).
 * @param {{ folder: { tipoControle: string, total: number, latestDate?: string, cover?: string }, onOpen: (tipoControle: string) => void }} props
 */
export function FolderCard({ folder, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(folder.tipoControle)}
      aria-label={`Abrir pasta ${folder.tipoControle}`}
      className={cn(
        "group grid gap-3 rounded-lg border-0 bg-transparent p-0 text-left",
        "transition-transform duration-200 ease-[var(--ease-standard)] hover:-translate-y-1 focus-visible:-translate-y-1 motion-reduce:transform-none motion-reduce:transition-none",
        FOCUS_RING,
      )}
    >
      <span aria-hidden="true" className="relative block pt-3">
        <span className="absolute left-0 top-0 h-4 w-2/5 rounded-t-md bg-tint/80 transition-colors duration-200 group-hover:bg-tint" />
        <span className="relative block aspect-[4/3] overflow-hidden rounded-lg border border-separator bg-tint-soft shadow-card transition-shadow duration-200 group-hover:shadow-lg">
          {folder.cover ? (
            <img
              src={folder.cover}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
            />
          ) : (
            <span className="grid size-full place-items-center text-tint">
              <Folder className="size-8" />
            </span>
          )}
        </span>
      </span>
      <span className="grid gap-0.5 px-0.5">
        <b className="text-[15px] font-semibold leading-snug text-label">{folder.tipoControle}</b>
        <small className="text-xs text-secondary-label">
          {folder.total} relatório{folder.total !== 1 && "s"} · Mais recente em {formatDate(folder.latestDate)}
        </small>
      </span>
    </button>
  );
}
