import * as RadixTooltip from "@radix-ui/react-tooltip";
import { cn } from "../../lib/cn";

/**
 * Mount once near the app root (App.jsx does). Shares open-delay between tooltips.
 * @param {{ delayDuration?: number, children: React.ReactNode }} props
 */
export function TooltipProvider({ delayDuration = 300, children }) {
  return (
    <RadixTooltip.Provider delayDuration={delayDuration} skipDelayDuration={200}>
      {children}
    </RadixTooltip.Provider>
  );
}

/**
 * Accessible tooltip (hover + keyboard focus) built on Radix.
 * Programmatic/pointer focus does not open it, so autofocus and restored focus stay quiet.
 * The trigger child must be focusable and forward refs (native elements do).
 * @param {object} props
 * @param {React.ReactNode} props.content - tooltip body; when falsy the child renders alone
 * @param {"top"|"right"|"bottom"|"left"} [props.side="top"]
 * @param {"start"|"center"|"end"} [props.align="center"]
 * @param {number} [props.delay] - per-tooltip open delay (ms)
 * @param {boolean} [props.open] / [props.onOpenChange] - optional controlled mode
 * @param {string} [props.className] - extra classes for the bubble
 * @param {React.ReactElement} props.children - trigger element
 */
/** Skips opening on focus that is not keyboard-visible (dialog autofocus, focus restored after a click). */
function ignorePointerFocus(event) {
  try {
    if (!event.currentTarget.matches(":focus-visible")) event.preventDefault();
  } catch {
    // :focus-visible unsupported: keep the default (open on focus).
  }
}

export function Tooltip({ content, side = "top", align = "center", delay, open, onOpenChange, className, children }) {
  if (!content) return children;
  return (
    <RadixTooltip.Root delayDuration={delay} open={open} onOpenChange={onOpenChange}>
      <RadixTooltip.Trigger asChild onFocus={ignorePointerFocus}>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            "z-[100] max-w-[min(18rem,calc(100vw-1rem))] rounded-sm bg-[#18231c] px-2.5 py-1.5 text-center text-xs font-semibold leading-snug text-white shadow-lg dark:bg-[#e9f2ec] dark:text-[#0c1210]",
            "data-[state=delayed-open]:animate-scale-in data-[state=instant-open]:animate-fade-in data-[state=closed]:animate-fade-out motion-reduce:animate-none",
            className,
          )}
        >
          {content}
          <RadixTooltip.Arrow className="fill-[#18231c] dark:fill-[#e9f2ec]" width={10} height={5} />
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
