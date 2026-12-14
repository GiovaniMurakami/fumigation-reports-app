import * as RadixTabs from "@radix-ui/react-tabs";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { Tooltip } from "./Tooltip";

/**
 * Tabs (Radix): arrow-key navigation, roving focus, fade-in on panel change.
 * @param {object} props
 * @param {Array<{ value: string, label: React.ReactNode, count?: number, disabled?: boolean, tooltip?: React.ReactNode }>} props.items
 *   `tooltip` describes the tab; shown on hover and on keyboard focus (arrow-key roving included).
 * @param {string} [props.value] - controlled value
 * @param {(value: string) => void} [props.onValueChange]
 * @param {string} [props.defaultValue] - uncontrolled initial value
 * @param {string} props["aria-label"] - accessible name of the tab list
 * @param {string} [props.listClassName]
 * @param {React.ReactNode} props.children - <TabsContent value="…"> panels
 */
export function Tabs({ items, value, onValueChange, defaultValue, listClassName, className, children, ...props }) {
  return (
    <RadixTabs.Root
      value={value}
      onValueChange={onValueChange}
      defaultValue={defaultValue ?? items?.[0]?.value}
      className={cn("grid gap-4", className)}
    >
      <RadixTabs.List
        aria-label={props["aria-label"]}
        className={cn(
          // w-full + flex-1 keep every tab visible on narrow screens (no hidden horizontal scroll).
          "flex w-full flex-wrap gap-1 rounded-md bg-fill p-1 sm:w-fit",
          listClassName,
        )}
      >
        {items.map((item) => (
          <Tooltip key={item.value} content={item.tooltip} side="bottom">
            <RadixTabs.Trigger
              value={item.value}
              disabled={item.disabled}
              className={cn(
                "group inline-flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-sm border-0 bg-transparent px-2 text-sm font-semibold text-secondary-label transition-[background-color,color,box-shadow] duration-150 hover:text-label disabled:opacity-50 sm:flex-initial sm:justify-start sm:gap-2 sm:px-3.5",
                "aria-selected:bg-surface aria-selected:text-label aria-selected:shadow-xs",
                FOCUS_RING,
              )}
            >
              {item.label}
              {item.count !== undefined ? (
                <span className="rounded-full bg-surface-muted px-1.5 text-[11px] font-bold leading-5 text-secondary-label group-aria-selected:bg-tint-soft group-aria-selected:text-tint">
                  {item.count}
                </span>
              ) : null}
            </RadixTabs.Trigger>
          </Tooltip>
        ))}
      </RadixTabs.List>
      {children}
    </RadixTabs.Root>
  );
}

/**
 * Panel for a tab. Inactive panels unmount unless `forceMount`.
 * @param {{ value: string, className?: string, forceMount?: boolean, children: React.ReactNode }} props
 */
export function TabsContent({ value, className, forceMount, children }) {
  return (
    <RadixTabs.Content
      value={value}
      forceMount={forceMount}
      className={cn(
        "outline-none data-[state=active]:animate-fade-in data-[state=inactive]:hidden motion-reduce:animate-none",
        className,
      )}
    >
      {children}
    </RadixTabs.Content>
  );
}
