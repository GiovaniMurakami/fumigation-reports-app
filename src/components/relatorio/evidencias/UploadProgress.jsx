import { AlertCircle, CheckCircle2, Clock, RotateCw } from "lucide-react";
import { cn } from "../../../lib/cn";
import { Button, Spinner } from "../../ui";

const STATUS = {
  pending: { text: "Na fila", Icon: Clock, className: "text-tertiary-label" },
  uploading: { text: "Enviando…", className: "text-tint" },
  done: { text: "Enviada", Icon: CheckCircle2, className: "text-success" },
  error: { text: "Falhou", Icon: AlertCircle, className: "text-danger" },
};

/** Status line for one upload item (icon + text), reused inside photo lists. */
export function UploadStatus({ status, error }) {
  const meta = STATUS[status] ?? STATUS.pending;
  const Icon = meta.Icon;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 font-semibold", meta.className)}>
      {status === "uploading" ? <Spinner size="sm" /> : <Icon aria-hidden="true" className="size-3.5 shrink-0" />}
      <span className="truncate">{meta.text}{status === "error" && error?.message ? ` · ${error.message}` : ""}</span>
    </span>
  );
}

/**
 * Upload summary for `useUploadFotos` state: progress bar, per-file status and
 * a retry button that re-sends only failed files.
 * @param {object} props
 * @param {Array<{ key: string, file: File, status: string, error?: Error }>} props.items
 * @param {{ done: number, failed: number, total: number }} props.progress
 * @param {boolean} [props.isUploading]
 * @param {() => void} [props.onRetry]
 * @param {boolean} [props.showFiles=true] - list each file (off when the photo list already shows status)
 */
export function UploadProgress({ items = [], progress, isUploading, onRetry, showFiles = true }) {
  if (!items.length) return null;
  const total = progress?.total ?? items.length;
  const done = progress?.done ?? items.filter((item) => item.status === "done").length;
  const failed = progress?.failed ?? items.filter((item) => item.status === "error").length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const title = isUploading
    ? `Enviando fotos: ${done}/${total}`
    : failed
      ? `${failed} ${failed === 1 ? "foto não foi enviada" : "fotos não foram enviadas"}`
      : `${done} ${done === 1 ? "foto enviada" : "fotos enviadas"}`;

  return (
    <div className={cn("grid gap-2 rounded-md border p-3", failed && !isUploading ? "border-danger/35 bg-danger-soft" : "border-separator bg-surface-muted")}>
      <div className="flex items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="text-sm font-semibold text-label">{title}</p>
        {failed > 0 && !isUploading && onRetry ? (
          <Button variant="secondary" size="sm" iconLeft={<RotateCw className="size-4" />} onClick={() => onRetry()}>
            Reenviar {failed === 1 ? "a que falhou" : "as que falharam"}
          </Button>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label="Progresso do envio das fotos"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 overflow-hidden rounded-full bg-fill"
      >
        <div
          className={cn("h-full rounded-full transition-[width] duration-300 ease-[var(--ease-standard)] motion-reduce:transition-none", failed ? "bg-danger" : "bg-tint")}
          style={{ width: `${percent}%` }}
        />
      </div>
      {showFiles ? (
        <ul className="grid gap-1 text-xs">
          {items.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-3">
              <span className="truncate text-secondary-label">{item.file?.name}</span>
              <UploadStatus status={item.status} error={item.error} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
