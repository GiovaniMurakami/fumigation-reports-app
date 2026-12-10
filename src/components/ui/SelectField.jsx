import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";
import { normalizeOptions } from "../../lib/options";
import { SELECT_CLASS } from "../../styles/uiClasses";
import { FieldShell } from "./FormField";

/**
 * Native select with FormField wiring. When the current value is not among the
 * options (legacy data) it is kept as an extra option so editing never drops it.
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {Array<string|{ value: string, label?: string, disabled?: boolean }>} props.options
 * @param {string} props.value
 * @param {(value: string, event: React.ChangeEvent) => void} props.onChange
 * @param {string|false} [props.placeholder="Selecione"] - empty first option; false to omit
 * @param {React.ReactNode} [props.hint] / [props.error] / [props.tooltip]
 * @param {boolean} [props.required] / [props.disabled]
 * @param {string} [props.id] / [props.name]
 * @param {string} [props.className] - wrapper classes
 */
export function SelectField({
  label,
  options,
  value,
  onChange,
  placeholder = "Selecione",
  hint,
  error,
  required,
  tooltip,
  className,
  selectClassName,
  ...selectProps
}) {
  const normalized = normalizeOptions(options);
  const current = value ?? "";
  const list = current && !normalized.some((option) => option.value === current)
    ? [{ value: current, label: current }, ...normalized]
    : normalized;
  return (
    <FieldShell label={label} id={selectProps.id} hint={hint} error={error} required={required} tooltip={tooltip} className={className}>
      {({ labelId: _labelId, ...control }) => (
        <div className="relative">
          <select
            {...selectProps}
            {...control}
            value={current}
            onChange={(event) => onChange?.(event.target.value, event)}
            className={cn(SELECT_CLASS, "appearance-none", selectClassName)}
          >
            {placeholder !== false ? <option value="">{placeholder}</option> : null}
            {list.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-secondary-label" />
        </div>
      )}
    </FieldShell>
  );
}
