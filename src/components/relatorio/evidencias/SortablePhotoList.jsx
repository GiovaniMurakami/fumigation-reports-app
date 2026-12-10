import { ArrowDown, ArrowUp, GripVertical, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "../../../lib/cn";
import { FOCUS_RING, HINT_CLASS } from "../../../styles/uiClasses";
import { IconButton, Tooltip } from "../../ui";
import { useFlip } from "./useFlip";

/**
 * Reorderable photo list: drag the handle (pointer events: mouse, touch, pen),
 * use the handle's ArrowUp/ArrowDown keys, or the up/down buttons. Moves animate
 * with FLIP; keys must be stable per item.
 * @template T
 * @param {object} props
 * @param {T[]} props.items
 * @param {(item: T, index: number) => string} props.getKey
 * @param {(item: T, index: number) => string} props.getName
 * @param {(item: T, index: number) => React.ReactNode} props.renderThumb
 * @param {(next: T[]) => void} props.onChange
 * @param {string} props.label - accessible name of the list
 * @param {React.ReactNode} [props.caption] - secondary line ("Evidência atual", "Nova foto")
 * @param {(item: T) => React.ReactNode} [props.renderStatus] - replaces the caption (upload status)
 * @param {number} [props.startIndex=0] - numbering offset (new photos come after existing ones)
 * @param {boolean} [props.disabled]
 */
export function SortablePhotoList({ items, getKey, getName, renderThumb, onChange, label, caption, renderStatus, startIndex = 0, disabled }) {
  const listId = useId();
  const listRef = useRef(null);
  const capture = useFlip(listRef);
  const [drag, setDrag] = useState(null);
  const [announcement, setAnnouncement] = useState("");

  const move = (from, to) => {
    if (from === to || to < 0 || to >= items.length) return;
    capture();
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
    setAnnouncement(`${getName(moved, from)} movida para a posição ${startIndex + to + 1}.`);
  };

  const removeAt = (index) => {
    capture();
    setAnnouncement(`${getName(items[index], index)} removida.`);
    onChange(items.filter((_, itemIndex) => itemIndex !== index));
  };

  const indexFromPoint = (x, y) => {
    const target = document.elementFromPoint?.(x, y)?.closest("[data-sort-index]");
    if (!target || target.closest("[data-sort-list]")?.dataset.sortList !== listId) return null;
    const index = Number(target.dataset.sortIndex);
    return Number.isInteger(index) ? index : null;
  };

  return (
    <>
      <ol ref={listRef} data-sort-list={listId} aria-label={label} className="grid gap-2">
        {items.map((item, index) => {
          const key = getKey(item, index);
          const position = startIndex + index + 1;
          const name = getName(item, index);
          const isDragged = drag?.from === index;
          const isTarget = drag && drag.over === index && drag.from !== index;
          return (
            <li
              key={key}
              data-flip-key={key}
              data-sort-index={index}
              className={cn(
                "relative flex items-center gap-3 rounded-md border bg-surface p-2 pr-1.5 transition-[border-color,background-color,box-shadow,opacity] duration-150 motion-reduce:transition-none",
                isDragged ? "z-10 border-tint opacity-70 shadow-lg" : "border-separator",
                isTarget && "border-tint bg-tint-soft",
              )}
            >
              <Tooltip content="Arraste ou use as setas ↑↓ para ordenar" className={drag ? "hidden" : undefined}>
                <button
                  type="button"
                  aria-label={`Arrastar foto ${position} (setas para mover)`}
                  disabled={disabled || items.length < 2}
                  className={cn(
                    "inline-flex h-12 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-sm border-0 bg-transparent text-tertiary-label hover:bg-fill hover:text-label active:cursor-grabbing disabled:cursor-default disabled:opacity-40",
                    FOCUS_RING,
                  )}
                  onPointerDown={(event) => {
                    if (event.button > 0) return;
                    event.preventDefault();
                    event.currentTarget.setPointerCapture?.(event.pointerId);
                    setDrag({ from: index, over: index });
                  }}
                  onPointerMove={(event) => {
                    if (!drag) return;
                    const over = indexFromPoint(event.clientX, event.clientY);
                    if (over != null && over !== drag.over) setDrag({ ...drag, over });
                  }}
                  onPointerUp={(event) => {
                    if (!drag) return;
                    const over = indexFromPoint(event.clientX, event.clientY) ?? drag.over;
                    setDrag(null);
                    move(drag.from, over);
                  }}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                      event.preventDefault();
                      move(index, index + (event.key === "ArrowUp" ? -1 : 1));
                    }
                  }}
                >
                  <GripVertical aria-hidden="true" className="size-4" />
                </button>
              </Tooltip>
              <div className="size-14 shrink-0 overflow-hidden rounded-sm bg-fill">{renderThumb(item, index)}</div>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate text-sm font-semibold text-label">{position}. {name}</span>
                <span className={HINT_CLASS}>{renderStatus ? renderStatus(item) : caption}</span>
              </div>
              <div className="flex shrink-0 items-center">
                <IconButton size="sm" label={`Mover foto ${position} para cima`} disabled={disabled || index === 0} onClick={() => move(index, index - 1)}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton size="sm" label={`Mover foto ${position} para baixo`} disabled={disabled || index === items.length - 1} onClick={() => move(index, index + 1)}>
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton size="sm" label={`Remover foto ${position}`} disabled={disabled} onClick={() => removeAt(index)} className="hover:text-danger">
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="sr-only">{announcement}</p>
    </>
  );
}
