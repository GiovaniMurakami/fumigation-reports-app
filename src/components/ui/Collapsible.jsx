import * as RadixCollapsible from "@radix-ui/react-collapsible";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";

/**
 * Disclosure with animated height (Radix Collapsible).
 * @param {object} props
 * @param {React.ReactNode} props.trigger - content of the toggle button (chevron is added)
 * @param {boolean} [props.open] / [props.onOpenChange] - controlled mode
 * @param {boolean} [props.defaultOpen]
 * @param {boolean} [props.disabled]
 * @param {string} [props.className] - root classes
 * @param {string} [props.triggerClassName]
 * @param {string} [props.contentClassName] - inner content wrapper classes
 * @param {React.ReactNode} props.children
 */
export function Collapsible({
  trigger,
  open,
  onOpenChange,
  defaultOpen,
  disabled,
  className,
  triggerClassName,
  contentClassName,
  children,
}) {
  return (
    <RadixCollapsible.Root open={open} onOpenChange={onOpenChange} defaultOpen={defaultOpen} disabled={disabled} className={className}>
      <RadixCollapsible.Trigger
        className={cn(
          "group flex w-full items-center justify-between gap-3 rounded-md border-0 bg-transparent p-0 text-left text-label disabled:cursor-not-allowed disabled:opacity-60",
          FOCUS_RING,
          triggerClassName,
        )}
      >
        <span className="min-w-0 flex-1">{trigger}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-5 shrink-0 text-secondary-label transition-transform duration-200 ease-[var(--ease-standard)] group-data-[state=open]:rotate-180 motion-reduce:transition-none"
        />
      </RadixCollapsible.Trigger>
      <RadixCollapsible.Content className="overflow-hidden data-[state=open]:animate-collapsible-open data-[state=closed]:animate-collapsible-close motion-reduce:animate-none">
        <div className={contentClassName}>{children}</div>
      </RadixCollapsible.Content>
    </RadixCollapsible.Root>
  );
}
