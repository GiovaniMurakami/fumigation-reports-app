import { Check, Copy, Link2Off, MessageCircle } from "lucide-react";
import { cn } from "../../lib/cn";
import { Button, Tooltip } from "../ui";

/** Wraps the button so the tooltip still works while it is disabled (disabled buttons get no pointer events). */
function WithTooltip({ content, disabled, children }) {
  return (
    <Tooltip content={content}>
      <span tabIndex={disabled ? 0 : undefined} className="inline-flex rounded-md outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-tint-ring">
        {children}
      </span>
    </Tooltip>
  );
}

/**
 * Copy / WhatsApp / Revoke buttons for a share package.
 * @param {object} props
 * @param {"copy"|"whatsapp"|"revoke"|null} [props.pendingAction] - action in progress for this package
 * @param {boolean} [props.copied] - shows the "Copiado" confirmation
 * @param {string} [props.disabledReason] - disables every button and explains why in the tooltip
 * @param {string} [props.copyLabel="Copiar pacote"]
 * @param {() => void} props.onCopy / props.onWhatsApp / props.onRevoke
 * @param {string} [props.className]
 */
export function PackageShareActions({
  pendingAction,
  copied,
  disabledReason,
  copyLabel = "Copiar pacote",
  onCopy,
  onWhatsApp,
  onRevoke,
  className,
}) {
  const busy = Boolean(pendingAction);
  const disabled = busy || Boolean(disabledReason);
  const reason = disabledReason || (busy ? "Aguarde, processando o pacote…" : "");
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="group" aria-label="Compartilhar pacote">
      <WithTooltip disabled={disabled} content={reason || "Gera o link público do pacote e copia a mensagem."}>
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          loading={pendingAction === "copy"}
          loadingText="Gerando…"
          onClick={onCopy}
          iconLeft={copied
            ? <Check key="ok" className="size-4 animate-copied text-tint motion-reduce:animate-none" />
            : <Copy key="copy" className="size-4" />}
        >
          <span aria-live="polite">{copied ? "Copiado" : copyLabel}</span>
        </Button>
      </WithTooltip>
      <WithTooltip disabled={disabled} content={reason || "Gera o link e abre o WhatsApp com a mensagem pronta."}>
        <Button
          variant="whatsapp"
          size="sm"
          disabled={disabled}
          loading={pendingAction === "whatsapp"}
          loadingText="Gerando…"
          onClick={onWhatsApp}
          iconLeft={<MessageCircle className="size-4" />}
        >
          WhatsApp
        </Button>
      </WithTooltip>
      <WithTooltip disabled={disabled} content={reason || "Desativa o link público deste pacote."}>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          loading={pendingAction === "revoke"}
          loadingText="Revogando…"
          onClick={onRevoke}
          iconLeft={<Link2Off className="size-4" />}
          className="text-danger-text hover:text-danger"
        >
          Revogar
        </Button>
      </WithTooltip>
    </div>
  );
}
