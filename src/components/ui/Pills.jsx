import { useRef } from "react";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { Tooltip } from "./Tooltip";

/**
 * Pill group. Single-select by default, with radio semantics (arrow keys / Home / End move and select).
 * With `multiple`, pills are toggles (checkbox semantics): arrows only move focus, click/Space toggles.
 * @param {object} props
 * @param {Array<{ value: string, label: React.ReactNode, count?: number, tooltip?: React.ReactNode, disabled?: boolean }>} props.options
 * @param {string | string[]} props.value - selected value (array when `multiple`)
 * @param {(value: string) => void} props.onChange - receives the clicked value (toggled value when `multiple`)
 * @param {boolean} [props.multiple]
 * @param {string} props["aria-label"] - accessible name of the group
 * @param {"sm"|"md"} [props.size="md"]
 * @param {string} [props.className]
 */
export function Pills({ options, value, onChange, multiple = false, size = "md", className, ...props }) {
  const refs = useRef([]);
  const enabled = options.map((option, index) => (option.disabled ? -1 : index)).filter((index) => index >= 0);
  const isActive = (option) => (multiple ? value.includes(option.value) : option.value === value);
  const selectedIndex = options.findIndex(isActive);
  const tabStop = selectedIndex >= 0 && !options[selectedIndex].disabled ? selectedIndex : enabled[0];

  const select = (index) => {
    const option = options[index];
    if (!option || option.disabled) return;
    refs.current[index]?.focus();
    if (multiple || option.value !== value) onChange?.(option.value);
  };

  const onKeyDown = (event, index) => {
    const position = enabled.indexOf(index);
    let next;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = enabled[(position + 1) % enabled.length];
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = enabled[(position - 1 + enabled.length) % enabled.length];
    else if (event.key === "Home") next = enabled[0];
    else if (event.key === "End") next = enabled[enabled.length - 1];
    if (next === undefined) return;
    event.preventDefault();
    if (multiple) refs.current[next]?.focus();
    else select(next);
  };

  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-label={props["aria-label"]}
      aria-labelledby={props["aria-labelledby"]}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {options.map((option, index) => {
        const active = isActive(option);
        const pill = (
          <button
            key={option.value}
            ref={(node) => { refs.current[index] = node; }}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={active}
            aria-disabled={option.disabled || undefined}
            disabled={option.disabled}
            tabIndex={index === tabStop ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
            data-state={active ? "on" : "off"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[var(--ease-standard)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45",
              size === "sm" ? "min-h-8 px-3 text-xs" : "min-h-9 px-3.5 text-[13px]",
              active
                ? "border-tint bg-tint text-on-tint shadow-[0_2px_8px_rgba(20,116,60,0.25)]"
                : "border-line bg-surface text-secondary-label hover:border-line-strong hover:bg-surface-muted hover:text-label",
              FOCUS_RING,
            )}
          >
            {option.label}
            {option.count !== undefined ? (
              <span
                className={cn(
                  "min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 transition-colors duration-200",
                  active ? "bg-white/25 text-on-tint" : "bg-fill text-secondary-label",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
        return option.tooltip ? (
          <Tooltip key={option.value} content={option.tooltip}>{pill}</Tooltip>
        ) : pill;
      })}
    </div>
  );
}
