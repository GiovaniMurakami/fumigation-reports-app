import { cn } from "../../lib/cn";
import { CARD_CLASS, HINT_CLASS, SECTION_TITLE_CLASS } from "../../styles/uiClasses";
import { ChipListEditor, InlineAlert, Skeleton } from "../ui";
import { cleanItems } from "./adminUtils";

/**
 * Global name list (funcionários or clientes) persisted on every add/remove.
 * `save(list)` must return a promise: the draft is only cleared when it
 * resolves, and the editor stays locked while a write is in flight.
 * @param {object} props
 * @param {string} props.title - card title
 * @param {string} props.label - chip editor label
 * @param {string[]} props.items - current names
 * @param {(names: string[], change: { added?: string, removed?: string }) => Promise<unknown>} props.save
 * @param {boolean} [props.loading]
 * @param {Error|null} [props.error] - load error
 * @param {string} [props.placeholder]
 * @param {string} [props.emptyText]
 * @param {React.ReactNode} [props.hint]
 */
export function GlobalNamesEditor({ title, label, items = [], save, loading = false, error = null, placeholder, emptyText, hint }) {
  return (
    <section className={cn(CARD_CLASS, "grid content-start gap-4")}>
      <div className="grid gap-1">
        <h2 className={SECTION_TITLE_CLASS}>{title}</h2>
        {hint ? <p className={HINT_CLASS}>{hint}</p> : null}
      </div>
      {error ? <InlineAlert tone="error">{error.message}</InlineAlert> : null}
      {loading ? (
        <Skeleton className="h-36 w-full rounded-md" />
      ) : (
        <ChipListEditor
          label={label}
          items={items}
          placeholder={placeholder}
          emptyText={emptyText}
          onAdd={(value) => save(cleanItems([...items, value]), { added: value })}
          onRemove={(value, index) => save(cleanItems(items.filter((_, itemIndex) => itemIndex !== index)), { removed: value })}
        />
      )}
    </section>
  );
}
