import * as RadixCheckbox from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import { useId } from "react";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";

/**
 * Checkbox (Radix) with optional label/description.
 * @param {object} props
 * @param {boolean|"indeterminate"} props.checked
 * @param {(checked: boolean) => void} props.onCheckedChange
 * @param {React.ReactNode} [props.label]
 * @param {React.ReactNode} [props.description]
 * @param {boolean} [props.disabled]
 * @param {string} [props.id]
 * @param {string} [props.name] / [props.value] - for native form submission
 * @param {string} [props.className] - wrapper classes
 */
export function Checkbox({ checked, onCheckedChange, label, description, disabled, id, name, value, className, ...props }) {
  const generatedId = useId();
  const checkboxId = id || generatedId;
  const descriptionId = description ? `${checkboxId}-description` : undefined;
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <RadixCheckbox.Root
        id={checkboxId}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange?.(next === true)}
        disabled={disabled}
        name={name}
        value={value}
        aria-describedby={descriptionId}
        className={cn(
          "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-[6px] border border-line-strong bg-control text-on-tint transition-[background-color,border-color] duration-150 hover:border-tint disabled:cursor-not-allowed disabled:opacity-50",
          "data-[state=checked]:border-tint data-[state=checked]:bg-tint data-[state=indeterminate]:border-tint data-[state=indeterminate]:bg-tint",
          FOCUS_RING,
        )}
        {...props}
      >
        <RadixCheckbox.Indicator className="data-[state=checked]:animate-scale-in motion-reduce:animate-none">
          {checked === "indeterminate" ? <Minus className="size-3.5" strokeWidth={3} aria-hidden="true" /> : <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      {label || description ? (
        <div className="grid gap-0.5">
          {label ? (
            <label htmlFor={checkboxId} className={cn("cursor-pointer text-sm font-semibold text-label", disabled && "cursor-not-allowed opacity-60")}>
              {label}
            </label>
          ) : null}
          {description ? <span id={descriptionId} className="text-xs text-secondary-label">{description}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
