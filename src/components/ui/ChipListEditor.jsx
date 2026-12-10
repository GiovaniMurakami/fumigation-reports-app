import { Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "../../lib/cn";
import { normalizeText } from "../../lib/options";
import { ERROR_TEXT_CLASS, HINT_CLASS, INPUT_CLASS, LABEL_CLASS, PANEL_CLASS } from "../../styles/uiClasses";
import { Button } from "./Button";
import { Spinner } from "./Spinner";
import { Tooltip } from "./Tooltip";

/**
 * Editable list of text chips. `onAdd`/`onRemove` may return promises: the draft is
 * only cleared after `onAdd` resolves, controls are disabled while saving, and a
 * rejection message is shown inline. Values are trimmed and de-duplicated
 * (case/accent-insensitive).
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {string[]} props.items
 * @param {(value: string) => void|Promise<unknown>} props.onAdd
 * @param {(value: string, index: number) => void|Promise<unknown>} props.onRemove
 * @param {(value: string) => string|null|undefined} [props.validate] - return an error message to block
 * @param {string} [props.placeholder]
 * @param {string} [props.addLabel="Adicionar"]
 * @param {React.ReactNode} [props.emptyText="Nenhum item cadastrado."]
 * @param {string} [props.duplicateMessage="Este item já está na lista."]
 * @param {React.ReactNode} [props.hint]
 * @param {"text"|"email"|"tel"} [props.inputType="text"]
 * @param {boolean} [props.disabled]
 * @param {string} [props.id]
 * @param {string} [props.className]
 */
export function ChipListEditor({
  label,
  items = [],
  onAdd,
  onRemove,
  validate,
  placeholder,
  addLabel = "Adicionar",
  emptyText = "Nenhum item cadastrado.",
  duplicateMessage = "Este item já está na lista.",
  hint,
  inputType = "text",
  disabled = false,
  id,
  className,
}) {
  const generatedId = useId().replace(/[^\w-]/g, "");
  const inputId = id || `chips${generatedId}`;
  const errorId = `${inputId}-error`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const busy = adding || removing !== null;

  const add = async () => {
    const value = draft.trim().replace(/\s+/g, " ");
    if (!value || busy || disabled) return;
    if (items.some((item) => normalizeText(item) === normalizeText(value))) {
      setError(duplicateMessage);
      return;
    }
    const validation = validate?.(value);
    if (validation) {
      setError(validation);
      return;
    }
    setError("");
    setAdding(true);
    try {
      await onAdd?.(value);
      setDraft("");
    } catch (err) {
      setError(err?.message || "Não foi possível adicionar.");
    } finally {
      setAdding(false);
    }
  };

  const remove = async (value, index) => {
    if (busy || disabled) return;
    setError("");
    setRemoving(index);
    try {
      await onRemove?.(value, index);
    } catch (err) {
      setError(err?.message || "Não foi possível remover.");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className={cn(PANEL_CLASS, "grid min-w-0 content-start gap-3", className)} aria-busy={busy || undefined}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className={cn(LABEL_CLASS, "text-sm text-label")}>{label}</label>
        <span className="whitespace-nowrap rounded-full bg-control-muted px-2 py-0.5 text-[11px] font-extrabold text-secondary-label">
          {items.length} {items.length === 1 ? "item" : "itens"}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input
          id={inputId}
          type={inputType}
          value={draft}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={[error ? errorId : null, hintId].filter(Boolean).join(" ") || undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void add();
            }
          }}
          className={INPUT_CLASS}
        />
        <Button
          variant="secondary"
          loading={adding}
          disabled={disabled || removing !== null || !draft.trim()}
          iconLeft={<Plus className="size-4" />}
          onClick={() => void add()}
        >
          {addLabel}
        </Button>
      </div>
      {error ? <p id={errorId} role="alert" className={ERROR_TEXT_CLASS}>{error}</p> : null}
      {hint ? <p id={hintId} className={HINT_CLASS}>{hint}</p> : null}
      <div className="max-h-52 overflow-auto pr-1">
        {items.length === 0 ? (
          <p className="rounded-sm border border-dashed border-line bg-control p-2.5 text-xs text-placeholder">{emptyText}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5" aria-label={typeof label === "string" ? label : undefined}>
            {items.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className="inline-flex max-w-full animate-scale-in items-center gap-1.5 rounded-sm border border-separator bg-control-muted py-1 pl-2.5 pr-1 text-xs font-bold text-control-text motion-reduce:animate-none"
              >
                <span className="truncate">{item}</span>
                <Tooltip content={`Remover ${item}`}>
                  <button
                    type="button"
                    aria-label={`Remover ${item}`}
                    disabled={disabled || busy}
                    onClick={() => void remove(item, index)}
                    className="inline-flex size-5 shrink-0 items-center justify-center rounded-[4px] border-0 bg-fill p-0 text-secondary-label hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                  >
                    {removing === index ? <Spinner size="sm" /> : <X aria-hidden="true" className="size-3" />}
                  </button>
                </Tooltip>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
