import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { matchesQuery, normalizeOptions, normalizeText } from "../../lib/options";
import { INPUT_CLASS, POPOVER_SURFACE_CLASS } from "../../styles/uiClasses";
import { FieldShell } from "./FormField";
import { Tooltip } from "./Tooltip";

/**
 * Searchable single-select (ARIA combobox + listbox) on a Radix Popover.
 * Focus stays in the input; ArrowUp/Down move, Enter selects, Esc closes.
 * @param {object} props
 * @param {React.ReactNode} props.label
 * @param {Array<string|{ value: string, label?: string, description?: string, disabled?: boolean }>} props.options
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.allowCustom] - lets the user commit a value that is not in the list
 * @param {string} [props.placeholder="Pesquisar ou selecionar"]
 * @param {React.ReactNode} [props.emptyText="Nenhum resultado"]
 * @param {boolean} [props.clearable=true] - shows a clear button when there is a value
 * @param {(option, query: string) => boolean} [props.filter] - defaults to accent-insensitive word match
 * @param {React.ReactNode} [props.hint] / [props.error] / [props.tooltip]
 * @param {boolean} [props.required] / [props.disabled]
 * @param {string} [props.id] / [props.name]
 * @param {string} [props.className]
 */
export function ComboboxField({
  label,
  options,
  value,
  onChange,
  allowCustom = false,
  placeholder = "Pesquisar ou selecionar",
  emptyText = "Nenhum resultado",
  clearable = true,
  filter = matchesQuery,
  hint,
  error,
  required,
  tooltip,
  disabled,
  id,
  name,
  className,
}) {
  const listboxId = `cb${useId().replace(/[^\w-]/g, "")}`;
  const anchorRef = useRef(null);
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const normalized = normalizeOptions(options);
  const selected = normalized.find((option) => option.value === value);
  const selectedLabel = selected?.label ?? (value || "");
  const filtered = normalized.filter((option) => filter(option, query));
  const trimmed = query.trim();
  const exact = normalized.some((option) => normalizeText(option.label) === normalizeText(trimmed));
  const items = allowCustom && trimmed && !exact
    ? [...filtered, { value: trimmed, label: `Usar “${trimmed}”`, custom: true }]
    : filtered;
  const safeActive = Math.min(activeIndex, Math.max(items.length - 1, 0));

  const openList = () => {
    if (disabled || open) return;
    setQuery("");
    setActiveIndex(Math.max(0, normalized.findIndex((option) => option.value === value)));
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const commit = (item) => {
    if (!item || item.disabled) return;
    onChange?.(item.value);
    close();
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (!items.length) return;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((safeActive + delta + items.length) % items.length);
    } else if (event.key === "Enter") {
      if (!open) return;
      event.preventDefault();
      commit(items[safeActive]);
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        close();
      }
    } else if (event.key === "Home" && open) {
      setActiveIndex(0);
    } else if (event.key === "End" && open) {
      setActiveIndex(Math.max(items.length - 1, 0));
    } else if (event.key === "Tab" && open) {
      close();
    }
  };

  const activeId = open && items.length ? `${listboxId}-opt-${safeActive}` : undefined;

  return (
    <FieldShell label={label} id={id} hint={hint} error={error} required={required} tooltip={tooltip} className={className}>
      {({ labelId, ...control }) => (
        <Popover.Root open={open} onOpenChange={(next) => (next ? openList() : close())}>
          <Popover.Anchor asChild>
            <div ref={anchorRef} className="relative">
              <input
                ref={inputRef}
                {...control}
                name={name}
                type="text"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={open ? listboxId : undefined}
                aria-activedescendant={activeId}
                disabled={disabled}
                placeholder={open && selectedLabel ? selectedLabel : placeholder}
                value={open ? query : selectedLabel}
                onChange={(event) => {
                  if (!open) setOpen(true);
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onClick={openList}
                onKeyDown={onKeyDown}
                onBlur={(event) => {
                  if (anchorRef.current?.contains(event.relatedTarget)) return;
                  if (open && allowCustom && trimmed && !exact) onChange?.(trimmed);
                  close();
                }}
                className={cn(INPUT_CLASS, "pr-16")}
              />
              <span className="absolute inset-y-0 right-2 flex items-center gap-0.5">
                {clearable && value && !disabled ? (
                  <Tooltip content="Limpar seleção">
                    <button
                      type="button"
                      aria-label="Limpar seleção"
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onChange?.("");
                        inputRef.current?.focus();
                      }}
                      className="inline-flex size-7 items-center justify-center rounded-sm border-0 bg-transparent text-tertiary-label hover:bg-fill hover:text-label"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </Tooltip>
                ) : null}
                <ChevronsUpDown aria-hidden="true" className="pointer-events-none size-4 text-secondary-label" />
              </span>
            </div>
          </Popover.Anchor>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={6}
              collisionPadding={8}
              onOpenAutoFocus={(event) => event.preventDefault()}
              onCloseAutoFocus={(event) => event.preventDefault()}
              onInteractOutside={(event) => {
                if (anchorRef.current?.contains(event.target)) event.preventDefault();
              }}
              className={cn(POPOVER_SURFACE_CLASS, "w-[var(--radix-popover-trigger-width)] min-w-56 p-1")}
            >
              <ul
                id={listboxId}
                role="listbox"
                aria-labelledby={labelId}
                className="max-h-64 overflow-y-auto overscroll-contain"
              >
                {items.length === 0 ? (
                  <li role="presentation" className="px-3 py-6 text-center text-sm text-secondary-label">
                    {emptyText}
                  </li>
                ) : (
                  items.map((item, index) => {
                    const isSelected = !item.custom && item.value === value;
                    return (
                      <li
                        key={item.custom ? `custom-${item.value}` : item.value}
                        id={`${listboxId}-opt-${index}`}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={item.disabled || undefined}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => commit(item)}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm text-label",
                          index === safeActive && "bg-fill",
                          item.custom && "font-semibold text-tint",
                          item.disabled && "cursor-not-allowed opacity-50",
                        )}
                      >
                        <span className="grid min-w-0 flex-1">
                          <span className="truncate">{item.label}</span>
                          {item.description ? <span className="truncate text-xs text-secondary-label">{item.description}</span> : null}
                        </span>
                        {isSelected ? <Check aria-hidden="true" className="size-4 shrink-0 text-tint" /> : null}
                      </li>
                    );
                  })
                )}
              </ul>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </FieldShell>
  );
}
