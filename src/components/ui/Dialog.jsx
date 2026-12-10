import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { Button } from "./Button";
import { Tooltip } from "./Tooltip";

const SIZE_CLASS = {
  sm: "w-[min(420px,calc(100vw-1.5rem))]",
  md: "w-[min(560px,calc(100vw-1.5rem))]",
  lg: "w-[min(760px,calc(100vw-1.5rem))]",
  xl: "w-[min(980px,calc(100vw-1.5rem))]",
};

/**
 * Modal dialog (Radix): focus trap, Esc/overlay close, enter/exit animation.
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {React.ReactNode} props.title - required for accessibility
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.footer] - action row (right aligned, stacks on mobile)
 * @param {"sm"|"md"|"lg"|"xl"} [props.size="md"]
 * @param {boolean} [props.dismissible=true] - false blocks Esc/overlay/close button (e.g. while saving)
 * @param {boolean} [props.hideClose]
 * @param {(e: Event) => void} [props.onOpenAutoFocus] - override initial focus
 * @param {string} [props.className] - extra classes for the panel
 * @param {React.ReactNode} props.children - body (scrolls when tall)
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  footer,
  size = "md",
  dismissible = true,
  hideClose = false,
  onOpenAutoFocus,
  className,
  children,
}) {
  const handleOpenChange = (next) => {
    if (!next && !dismissible) return;
    onOpenChange?.(next);
  };
  return (
    <RadixDialog.Root open={open} onOpenChange={handleOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay
          className="fixed inset-0 z-[60] bg-[rgba(8,18,12,0.5)] backdrop-blur-[2px] data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out motion-reduce:animate-none"
        />
        <RadixDialog.Content
          onOpenAutoFocus={onOpenAutoFocus}
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed left-1/2 top-1/2 z-[61] flex max-h-[min(90dvh,900px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-separator bg-surface text-label shadow-overlay outline-none",
            "data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out motion-reduce:animate-none",
            SIZE_CLASS[size] ?? SIZE_CLASS.md,
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-separator px-5 pb-4 pt-5 sm:px-6">
            <div className="grid min-w-0 gap-1">
              <RadixDialog.Title className="font-display text-lg font-semibold leading-snug tracking-tight text-label">
                {title}
              </RadixDialog.Title>
              {description ? (
                <RadixDialog.Description className="text-sm text-secondary-label">{description}</RadixDialog.Description>
              ) : null}
            </div>
            {!hideClose ? (
              <Tooltip content="Fechar (Esc)" side="left">
                <RadixDialog.Close
                  disabled={!dismissible}
                  aria-label="Fechar"
                  className={cn(
                    "-mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-transparent bg-transparent text-secondary-label transition-colors hover:bg-fill hover:text-label disabled:opacity-40",
                    FOCUS_RING,
                  )}
                >
                  <X aria-hidden="true" className="size-5" />
                </RadixDialog.Close>
              </Tooltip>
            ) : null}
          </div>
          {children != null && children !== false ? (
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          ) : null}
          {footer ? (
            <div className="flex flex-col-reverse gap-2 border-t border-separator bg-surface-muted/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              {footer}
            </div>
          ) : null}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/**
 * Confirmation dialog with cancel/confirm actions.
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {string} [props.confirmLabel="Confirmar"]
 * @param {string} [props.cancelLabel="Cancelar"]
 * @param {"primary"|"danger"} [props.tone="primary"]
 * @param {boolean} [props.loading] - disables both buttons and blocks dismissal
 * @param {() => void|Promise<void>} props.onConfirm
 * @param {React.ReactNode} [props.children] - extra body content
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "primary",
  loading = false,
  onConfirm,
  children,
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      dismissible={!loading}
      footer={(
        <>
          <Button variant="secondary" disabled={loading} onClick={() => onOpenChange?.(false)}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} loading={loading} onClick={() => onConfirm?.()}>
            {confirmLabel}
          </Button>
        </>
      )}
    >
      {children}
    </Dialog>
  );
}
