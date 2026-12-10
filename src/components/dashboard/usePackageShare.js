import { useCallback, useEffect, useRef, useState } from "react";
import { useCompartilharPacote, useRevogarPacote } from "../../hooks";
import { SHARE_TEXT, whatsappLink } from "./dashboardUtils";

const COPIED_MS = 2000;

async function writeClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("Não foi possível copiar o link do pacote.");
}

/**
 * Package share/revoke flow shared by the daily and weekly views.
 * `run(descriptor, action)` takes a descriptor from `buildDailyShare` /
 * `buildWeeklyShare` and an action: "copy" | "whatsapp" | "revoke".
 * @returns {{
 *   notice: { message: string, tone: "info"|"success"|"error", whatsappUrl?: string } | null,
 *   pending: { key: string, action: string } | null,
 *   copiedKey: string,
 *   run: (descriptor: object, action: "copy"|"whatsapp"|"revoke") => Promise<void>,
 *   clearNotice: () => void,
 * }}
 */
export function usePackageShare() {
  const compartilhar = useCompartilharPacote();
  const revogar = useRevogarPacote();
  const [notice, setNotice] = useState(null);
  const [pending, setPending] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const flashCopied = (key) => {
    setCopiedKey(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopiedKey(""), COPIED_MS);
  };

  const run = async (descriptor, action) => {
    setNotice({ tone: "info", message: action === "revoke" ? SHARE_TEXT.revoking : SHARE_TEXT.generating });
    setPending({ key: descriptor.key, action });
    try {
      if (action === "revoke") {
        await revogar.mutateAsync(descriptor.revokeParams);
        setNotice({ tone: "success", message: SHARE_TEXT.revoked });
        return;
      }
      if (!descriptor.relatorioIds.length) throw new Error(descriptor.emptyError);
      const data = await compartilhar.mutateAsync(descriptor.shareParams);
      const total = data?.total || descriptor.relatorioIds.length;
      const unit = descriptor.unit(total);
      const { texto, whatsapp } = descriptor.messages(data?.url, total);
      if (action === "copy") {
        await writeClipboard(texto);
        flashCopied(descriptor.key);
        setNotice({ tone: "success", message: SHARE_TEXT.copied(total, unit) });
        return;
      }
      const url = whatsappLink(whatsapp);
      // `noopener` in the features string makes window.open return null even on success.
      const opened = window.open(url, "_blank");
      if (opened) {
        opened.opener = null;
        setNotice({ tone: "success", message: SHARE_TEXT.sent(total, unit) });
      } else {
        setNotice({ tone: "info", message: SHARE_TEXT.popupBlocked, whatsappUrl: url });
      }
    } catch (error) {
      setNotice({ tone: "error", message: error?.message || SHARE_TEXT.failed });
    } finally {
      setPending(null);
    }
  };

  const clearNotice = useCallback(() => setNotice(null), []);

  return { notice, pending, copiedKey, run, clearNotice };
}
