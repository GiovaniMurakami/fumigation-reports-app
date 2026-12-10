import { Check, Plus } from "lucide-react";
import { cn } from "../../../lib/cn";
import { FOCUS_RING, LINK_CLASS } from "../../../styles/uiClasses";
import { FieldShell } from "../../ui";

const productParts = (option) => {
  const [name, ...details] = String(option).split(/\s+-\s+|\s+\/\s+/);
  return { name: name.trim(), detail: details.join(" / ").trim() };
};

/**
 * Toggle-card picker for products (multi-select by default).
 * @param {object} props
 * @param {string} props.id - group id (error/focus anchor)
 * @param {React.ReactNode} props.label
 * @param {string[]} props.options
 * @param {string[]|string} props.value - array when `multiple`, string otherwise
 * @param {(value: string[]|string) => void} props.onChange
 * @param {boolean} [props.multiple=true]
 * @param {React.ReactNode} [props.hint] / [props.error] / [props.tooltip]
 * @param {boolean} [props.disabled]
 */
export function ProductPicker({ id, label, options = [], value, onChange, multiple = true, hint, error, tooltip, disabled }) {
  const selected = multiple ? (Array.isArray(value) ? value : []) : (value ? [value] : []);
  const extra = selected.filter((item) => !options.includes(item));
  const list = [...options, ...extra];

  const toggle = (option) => {
    if (!multiple) {
      onChange(selected.includes(option) ? "" : option);
      return;
    }
    onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
  };

  const summary = selected.length
    ? `${selected.length} selecionado${selected.length > 1 ? "s" : ""}`
    : multiple ? "Selecione os produtos utilizados no serviço." : "Selecione o produto utilizado no serviço.";

  return (
    <FieldShell
      label={label}
      id={id}
      labelAs="none"
      hint={hint ?? summary}
      error={error}
      tooltip={tooltip}
      labelAside={selected.length > 0 && !disabled ? (
        <button type="button" className={cn(LINK_CLASS, "border-0 bg-transparent text-xs")} onClick={() => onChange(multiple ? [] : "")}>
          Limpar
        </button>
      ) : null}
    >
      {({ labelId, id: groupId, ...control }) => (
        <div
          id={groupId}
          role="group"
          aria-labelledby={labelId}
          aria-describedby={control["aria-describedby"]}
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {list.map((option) => {
            const parts = productParts(option);
            const active = selected.includes(option);
            return (
              <button
                type="button"
                key={option}
                aria-pressed={active}
                disabled={disabled}
                title={option}
                onClick={() => toggle(option)}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-md border px-3 py-2 text-left transition-[background-color,border-color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:opacity-60",
                  active ? "border-tint bg-tint-soft shadow-[inset_0_0_0_1px_var(--color-tint)]" : "border-line bg-control hover:border-line-strong",
                  control["aria-invalid"] && !active && "border-danger/60",
                  FOCUS_RING,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-150",
                    active ? "bg-tint text-on-tint" : "bg-fill text-secondary-label",
                  )}
                >
                  {active ? <Check className="size-3.5 animate-scale-in motion-reduce:animate-none" strokeWidth={3} /> : <Plus className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="grid min-w-0">
                  <span className="truncate text-sm font-semibold text-label">{parts.name}</span>
                  {parts.detail ? <span className="truncate text-xs text-secondary-label">{parts.detail}</span> : null}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </FieldShell>
  );
}
