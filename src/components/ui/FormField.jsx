import { Info } from "lucide-react";
import { cloneElement, isValidElement, useId } from "react";
import { cn } from "../../lib/cn";
import {
  ERROR_TEXT_CLASS,
  FIELD_WRAPPER_CLASS,
  HINT_CLASS,
  INPUT_CLASS,
  LABEL_CLASS,
  REQUIRED_MARK_CLASS,
  TEXTAREA_CLASS,
} from "../../styles/uiClasses";
import { Tooltip } from "./Tooltip";

/** Small "i" button that explains a technical term. */
export function InfoTip({ content, label = "Mais informações" }) {
  if (!content) return null;
  return (
    <Tooltip content={content}>
      <button
        type="button"
        aria-label={label}
        className="inline-flex size-5 items-center justify-center rounded-full border-0 bg-transparent p-0 text-tertiary-label hover:text-tint focus-visible:outline-2 focus-visible:outline-tint-ring"
      >
        <Info aria-hidden="true" className="size-3.5" />
      </button>
    </Tooltip>
  );
}

/**
 * Label/hint/error scaffold shared by every field. Generates ids and passes the
 * accessibility props for the control to `children` (render function).
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {string} [props.id] - control id (generated when omitted)
 * @param {React.ReactNode} [props.hint]
 * @param {React.ReactNode} [props.error] - truthy marks the control aria-invalid
 * @param {boolean} [props.required] - shows "*" and sets aria-required
 * @param {React.ReactNode} [props.tooltip] - info tooltip next to the label
 * @param {React.ReactNode} [props.labelAside] - right side of the label row (e.g. "Limpar")
 * @param {"label"|"legend"|"none"} [props.labelAs="label"] - "none" renders a plain span (for groups)
 * @param {string} [props.className]
 * @param {(control: { id: string, "aria-invalid"?: true, "aria-required"?: true, "aria-describedby"?: string, labelId: string }) => React.ReactNode} props.children
 */
export function FieldShell({ label, id, hint, error, required, tooltip, labelAside, labelAs = "label", className, children }) {
  const generatedId = useId();
  const controlId = id || `f${generatedId.replace(/[^\w-]/g, "")}`;
  const labelId = `${controlId}-label`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
  const control = {
    id: controlId,
    labelId,
    "aria-invalid": error ? true : undefined,
    "aria-required": required ? true : undefined,
    "aria-describedby": describedBy,
  };
  const LabelTag = labelAs === "label" ? "label" : "span";
  return (
    <div className={cn(FIELD_WRAPPER_CLASS, "rounded-sm", className)} data-field={controlId}>
      {label ? (
        <div className="flex min-h-5 items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1">
            <LabelTag id={labelId} htmlFor={labelAs === "label" ? controlId : undefined} className={LABEL_CLASS}>
              {label}
              {required ? <span aria-hidden="true" className={REQUIRED_MARK_CLASS}>*</span> : null}
            </LabelTag>
            <InfoTip content={tooltip} label={typeof label === "string" ? `Sobre ${label}` : undefined} />
          </span>
          {labelAside}
        </div>
      ) : null}
      {children(control)}
      {error ? <p id={errorId} className={ERROR_TEXT_CLASS}>{error}</p> : null}
      {hint ? <p id={hintId} className={HINT_CLASS}>{hint}</p> : null}
    </div>
  );
}

/**
 * Text field (input or textarea) with label, hint, error and a11y wiring.
 * Pass `children` to render a custom control: either a render function receiving
 * `{ id, aria-invalid, aria-required, aria-describedby }`, or an element that
 * gets those props cloned in.
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {string} [props.id]
 * @param {string} [props.name]
 * @param {string|number} [props.value]
 * @param {(value: string, event: React.ChangeEvent) => void} [props.onChange]
 * @param {(raw: string) => string} [props.mask] - transforms the typed value before onChange (e.g. uppercase plate)
 * @param {"input"|"textarea"} [props.as="input"]
 * @param {string} [props.type="text"]
 * @param {"text"|"numeric"|"decimal"|"tel"|"email"|"search"|"url"} [props.inputMode]
 * @param {React.ReactNode} [props.hint] / [props.error] / [props.tooltip]
 * @param {boolean} [props.required]
 * @param {number} [props.rows=3] - textarea rows
 * @param {string} [props.className] - wrapper classes
 * @param {string} [props.inputClassName] - control classes
 * Remaining props (placeholder, disabled, autoComplete, maxLength, onBlur, …) go to the control.
 */
export function FormField({
  label,
  id,
  hint,
  error,
  required,
  tooltip,
  labelAside,
  className,
  inputClassName,
  as = "input",
  type = "text",
  rows = 3,
  value,
  onChange,
  mask,
  children,
  ...inputProps
}) {
  return (
    <FieldShell label={label} id={id} hint={hint} error={error} required={required} tooltip={tooltip} labelAside={labelAside} className={className}>
      {({ labelId: _labelId, ...control }) => {
        if (typeof children === "function") return children(control);
        if (isValidElement(children)) {
          const merged = Object.fromEntries(
            Object.entries(control).filter(([key]) => children.props[key] === undefined),
          );
          return cloneElement(children, merged);
        }
        if (children) return children;
        const handleChange = (event) => {
          const raw = event.target.value;
          onChange?.(mask ? mask(raw) : raw, event);
        };
        const common = {
          ...inputProps,
          ...control,
          value: value ?? "",
          onChange: handleChange,
        };
        return as === "textarea" ? (
          <textarea rows={rows} {...common} className={cn(TEXTAREA_CLASS, inputClassName)} />
        ) : (
          <input type={type} {...common} className={cn(INPUT_CLASS, inputClassName)} />
        );
      }}
    </FieldShell>
  );
}
