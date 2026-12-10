import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "../../lib/cn";

const TONE = {
  info: { className: "border-tint/25 bg-info-soft text-info-text", Icon: Info },
  success: { className: "border-success/30 bg-success-soft text-success", Icon: CheckCircle2 },
  warning: { className: "border-warning/30 bg-warning-soft text-warning", Icon: AlertTriangle },
  error: { className: "border-danger/35 bg-danger-soft text-danger-text", Icon: AlertCircle },
};

/**
 * Inline status message.
 * @param {object} props
 * @param {"info"|"success"|"warning"|"error"} [props.tone="info"]
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.action] - e.g. a "Tentar de novo" button
 * @param {boolean} [props.live] - announce politely (role=status; errors use role=alert)
 * @param {string} [props.className]
 * @param {React.ReactNode} props.children
 */
export function InlineAlert({ tone = "info", title, action, live = false, className, children }) {
  const { className: toneClass, Icon } = TONE[tone] ?? TONE.info;
  const role = live ? (tone === "error" ? "alert" : "status") : undefined;
  return (
    <div role={role} className={cn("flex animate-fade-in items-start gap-3 rounded-md border px-3.5 py-3 text-sm motion-reduce:animate-none", toneClass, className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="grid min-w-0 flex-1 gap-0.5">
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div className="font-medium leading-snug">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
