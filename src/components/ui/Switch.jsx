import * as RadixSwitch from "@radix-ui/react-switch";
import { useId } from "react";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";

/**
 * Toggle switch (Radix, role=switch).
 * @param {object} props
 * @param {boolean} props.checked
 * @param {(checked: boolean) => void} props.onCheckedChange
 * @param {React.ReactNode} [props.label] - rendered to the right; otherwise pass aria-label
 * @param {React.ReactNode} [props.description]
 * @param {boolean} [props.disabled]
 * @param {string} [props.id]
 * @param {string} [props.className]
 */
export function Switch({ checked, onCheckedChange, label, description, disabled, id, className, ...props }) {
  const generatedId = useId();
  const switchId = id || generatedId;
  const descriptionId = description ? `${switchId}-description` : undefined;
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <RadixSwitch.Root
        id={switchId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={descriptionId}
        className={cn(
          "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent bg-line-strong transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-tint",
          FOCUS_RING,
        )}
        {...props}
      >
        <RadixSwitch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-transform duration-200 ease-[var(--ease-standard)] data-[state=checked]:translate-x-[18px] motion-reduce:transition-none" />
      </RadixSwitch.Root>
      {label || description ? (
        <div className="grid gap-0.5">
          {label ? (
            <label htmlFor={switchId} className={cn("cursor-pointer text-sm font-semibold text-label", disabled && "cursor-not-allowed opacity-60")}>
              {label}
            </label>
          ) : null}
          {description ? <span id={descriptionId} className="text-xs text-secondary-label">{description}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
