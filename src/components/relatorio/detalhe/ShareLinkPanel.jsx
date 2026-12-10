import { Link2, Link2Off, MessageCircle } from "lucide-react";
import { useId, useState } from "react";
import { useCompartilharRelatorio, useRevogarCompartilhamento } from "../../../hooks";
import { cn } from "../../../lib/cn";
import { CARD_CLASS, INPUT_CLASS, LABEL_CLASS, MUTED_TEXT_CLASS, SECTION_TITLE_CLASS } from "../../../styles/uiClasses";
import { Button, CopyButton, InfoTip, InlineAlert, useToast } from "../../ui";
import { LINK_PUBLICO_TOOLTIP, tipoLabel, whatsAppMessage } from "./reportDetailUtils";

/**
 * Public link management: create + copy, copy, WhatsApp and revoke. The
 * mutations keep the cached report (`linkCompartilhamento`,
 * `compartilhamentoAtivo`) in sync, so `item` re-renders with the new link.
 * @param {{ item: object, className?: string }} props
 */
export function ShareLinkPanel({ item, className }) {
  const { toast } = useToast();
  const inputId = `share${useId().replace(/[^\w-]/g, "")}`;
  const compartilhar = useCompartilharRelatorio();
  const revogar = useRevogarCompartilhamento();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const url = item.linkCompartilhamento || "";
  const ativo = Boolean(url || item.compartilhamentoAtivo);

  const run = async (kind, task) => {
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err?.message || "Não foi possível concluir a operação.");
    } finally {
      setBusy("");
    }
  };

  const gerarECopiar = () => run("gerar", async () => {
    const data = await compartilhar.mutateAsync(item.id);
    try {
      await navigator.clipboard?.writeText(data.url);
      toast("Link copiado.", "ok");
    } catch {
      /* the link is visible in the field below */
    }
  });

  const whatsapp = () => run("whatsapp", async () => {
    const data = await compartilhar.mutateAsync(item.id);
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsAppMessage(item, data.url))}`;
    const opened = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    if (!opened) setError("Permita pop-ups ou use o link gerado abaixo para abrir o WhatsApp.");
  });

  const revogarLink = () => run("revogar", async () => {
    await revogar.mutateAsync(item.id);
    toast("Link público revogado.", "ok");
  });

  return (
    <section className={cn(CARD_CLASS, "grid gap-4", className)} aria-labelledby={`${inputId}-title`}>
      <div className="grid gap-1">
        <h2 id={`${inputId}-title`} className={cn(SECTION_TITLE_CLASS, "inline-flex items-center gap-1.5")}>
          Link público do relatório
          <InfoTip content={LINK_PUBLICO_TOOLTIP} label="O que é o link público?" />
        </h2>
        <p className={MUTED_TEXT_CLASS}>
          {ativo
            ? `Quem tiver o link vê este relatório de ${tipoLabel(item) || "controle"} sem precisar entrar.`
            : "Gere um link para enviar o relatório ao cliente, sem login."}
        </p>
      </div>
      {url ? (
        <div className="grid gap-1.5">
          <label htmlFor={inputId} className={LABEL_CLASS}>Link</label>
          <input
            id={inputId}
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className={cn(INPUT_CLASS, "font-mono text-[13px]")}
          />
        </div>
      ) : null}
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      <div className="flex flex-wrap gap-2">
        {url ? (
          <CopyButton
            text={url}
            disabled={Boolean(busy)}
            onCopied={(err) => {
              if (err) setError("Não foi possível copiar. Selecione o link e copie manualmente.");
            }}
          />
        ) : (
          <Button variant="secondary" iconLeft={<Link2 className="size-4" />} loading={busy === "gerar"} disabled={Boolean(busy)} onClick={gerarECopiar}>
            Copiar link
          </Button>
        )}
        <Button variant="whatsapp" iconLeft={<MessageCircle className="size-4" />} loading={busy === "whatsapp"} disabled={Boolean(busy)} onClick={whatsapp}>
          Compartilhar no WhatsApp
        </Button>
        {ativo ? (
          <Button variant="ghost" iconLeft={<Link2Off className="size-4" />} loading={busy === "revogar"} disabled={Boolean(busy)} onClick={revogarLink} className="text-danger hover:text-danger">
            Revogar link
          </Button>
        ) : null}
      </div>
    </section>
  );
}
