import { cn } from "../../lib/cn";
import {
  BUTTON_BASE_CLASS,
  BUTTON_SIZE_CLASS,
  BUTTON_VARIANT_CLASS,
  ICON_BUTTON_SIZE_CLASS,
} from "../../styles/uiClasses";
import { Spinner } from "./Spinner";
import { Tooltip } from "./Tooltip";

/**
 * Button.
 * @param {object} props
 * @param {"primary"|"secondary"|"ghost"|"danger"|"whatsapp"} [props.variant="primary"]
 * @param {"sm"|"md"|"lg"} [props.size="md"]
 * @param {boolean} [props.loading] - shows a spinner, disables and sets aria-busy
 * @param {string} [props.loadingText] - replaces children while loading
 * @param {React.ReactNode} [props.iconLeft] / [props.iconRight]
 * @param {boolean} [props.block] - full width
 * @param {"button"|"submit"|"reset"} [props.type="button"]
 * Other props (onClick, disabled, aria-*, ref…) go to the <button>.
 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingText,
  iconLeft,
  iconRight,
  block = false,
  disabled = false,
  type = "button",
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        BUTTON_BASE_CLASS,
        BUTTON_VARIANT_CLASS[variant] ?? BUTTON_VARIANT_CLASS.primary,
        BUTTON_SIZE_CLASS[size] ?? BUTTON_SIZE_CLASS.md,
        block && "w-full",
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : iconLeft ? <span aria-hidden="true" className="inline-flex">{iconLeft}</span> : null}
      {loading && loadingText ? loadingText : children}
      {iconRight && !loading ? <span aria-hidden="true" className="inline-flex">{iconRight}</span> : null}
    </button>
  );
}

/**
 * Icon-only button. `label` is required: it becomes the aria-label and the tooltip.
 * @param {object} props
 * @param {string} props.label
 * @param {React.ReactNode} props.children - the icon
 * @param {"primary"|"secondary"|"ghost"|"danger"|"whatsapp"} [props.variant="ghost"]
 * @param {"sm"|"md"|"lg"} [props.size="md"]
 * @param {"top"|"right"|"bottom"|"left"} [props.tooltipSide="top"]
 * @param {boolean} [props.showTooltip=true]
 * @param {boolean} [props.loading]
 */
export function IconButton({
  label,
  variant = "ghost",
  size = "md",
  tooltipSide = "top",
  showTooltip = true,
  loading = false,
  disabled = false,
  type = "button",
  className,
  children,
  ...props
}) {
  if (import.meta.env.DEV && !label) console.warn("IconButton requires a `label`.");
  const button = (
    <button
      type={type}
      aria-label={label}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        BUTTON_BASE_CLASS,
        BUTTON_VARIANT_CLASS[variant] ?? BUTTON_VARIANT_CLASS.ghost,
        ICON_BUTTON_SIZE_CLASS[size] ?? ICON_BUTTON_SIZE_CLASS.md,
        "p-0",
        className,
      )}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : <span aria-hidden="true" className="inline-flex">{children}</span>}
    </button>
  );
  return showTooltip ? <Tooltip content={label} side={tooltipSide}>{button}</Tooltip> : button;
}
