import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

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
  if (!ok) throw new Error("Não foi possível copiar.");
}

/**
 * Copies `text` to the clipboard and shows a "Copiado" confirmation for `resetMs`.
 * @param {object} props
 * @param {string} props.text
 * @param {React.ReactNode} [props.children="Copiar link"]
 * @param {string} [props.copiedLabel="Copiado"]
 * @param {number} [props.resetMs=2000]
 * @param {(error?: Error) => void} [props.onCopied] - called with an error when copying fails
 * Other Button props (variant, size, block…) are forwarded.
 */
export function CopyButton({ text, children = "Copiar link", copiedLabel = "Copiado", resetMs = 2000, onCopied, variant = "secondary", ...props }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await writeClipboard(text);
      setCopied(true);
      onCopied?.();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), resetMs);
    } catch (error) {
      onCopied?.(error);
    }
  };

  return (
    <Button
      variant={variant}
      onClick={copy}
      disabled={!text}
      iconLeft={copied
        ? <Check key="ok" className="size-4 animate-copied text-tint motion-reduce:animate-none" />
        : <Copy key="copy" className="size-4" />}
      {...props}
    >
      <span aria-live="polite">{copied ? copiedLabel : children}</span>
    </Button>
  );
}
