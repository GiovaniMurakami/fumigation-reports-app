import { FileDown, Pencil, Share2, Trash2, Wind } from "lucide-react";
import { cn } from "../../../lib/cn";
import { FOCUS_RING } from "../../../styles/uiClasses";
import { formatDate } from "../../../utils/formatters";
import { IconButton, Tooltip } from "../../ui";
import { aeracaoStatus } from "./reportDetailUtils";

const ADMIN_ONLY = "Apenas administradores podem";

/**
 * Icon button that, when disabled, still shows a tooltip explaining why
 * (disabled buttons get no pointer/focus events, so a focusable wrapper
 * carries the tooltip and the accessible description).
 */
function ActionButton({ label, disabledReason, className, ...props }) {
  if (!disabledReason) return <IconButton label={label} variant="secondary" className={className} {...props} />;
  return (
    <Tooltip content={`${label}: ${disabledReason}`}>
      <span tabIndex={0} aria-label={`${label} (indisponível: ${disabledReason})`} className={cn("inline-flex rounded-md", FOCUS_RING)}>
        <IconButton label={label} variant="secondary" showTooltip={false} disabled aria-hidden="true" tabIndex={-1} className={className} {...props} />
      </span>
    </Tooltip>
  );
}

/**
 * Report toolbar: PDF, share, edit, aeration and delete.
 * Visibility follows the legacy rules: public view only exports the PDF;
 * sharing needs write access; edit/aeration/delete are admin-only (shown
 * disabled with the reason to other signed-in users).
 * @param {object} props
 * @param {object} props.item
 * @param {boolean} props.shared - public (token) view
 * @param {boolean} props.canWrite - admin or funcionário
 * @param {boolean} props.canManage - admin
 * @param {boolean} [props.shareOpen] - share panel visible (aria-pressed)
 * @param {() => void} [props.onToggleShare]
 * @param {() => void} props.onExportPdf
 * @param {boolean} [props.exportingPdf]
 * @param {() => void} [props.onEdit]
 * @param {() => void} [props.onAeration]
 * @param {() => void} [props.onDelete]
 */
export function ReportActions({
  item,
  shared,
  canWrite,
  canManage,
  shareOpen,
  onToggleShare,
  onExportPdf,
  exportingPdf,
  onEdit,
  onAeration,
  onDelete,
}) {
  const aeracao = aeracaoStatus(item);
  const aeracaoReason = !aeracao
    ? ""
    : aeracao.aerado
      ? `aeração já registrada${aeracao.data ? ` em ${formatDate(aeracao.data)}` : ""}.`
      : !canManage
        ? `${ADMIN_ONLY} registrar a aeração.`
        : "";

  return (
    <div role="group" aria-label="Ações do relatório" className="flex flex-wrap items-center gap-2">
      <ActionButton label="Exportar PDF" loading={exportingPdf} onClick={onExportPdf}>
        <FileDown className="size-[18px]" />
      </ActionButton>
      {!shared && canWrite ? (
        <ActionButton label="Compartilhar" aria-pressed={Boolean(shareOpen)} aria-controls="painel-compartilhamento" onClick={onToggleShare} className={shareOpen ? "border-tint! text-tint!" : undefined}>
          <Share2 className="size-[18px]" />
        </ActionButton>
      ) : null}
      {!shared ? (
        <>
          {aeracao ? (
            <ActionButton label="Registrar aeração" disabledReason={aeracaoReason} onClick={onAeration}>
              <Wind className="size-[18px]" />
            </ActionButton>
          ) : null}
          <ActionButton label="Editar relatório" disabledReason={canManage ? "" : `${ADMIN_ONLY} editar relatórios.`} onClick={onEdit}>
            <Pencil className="size-[18px]" />
          </ActionButton>
          <ActionButton
            label="Excluir relatório"
            disabledReason={canManage ? "" : `${ADMIN_ONLY} excluir relatórios.`}
            onClick={onDelete}
            className="text-danger! hover:bg-danger-soft!"
          >
            <Trash2 className="size-[18px]" />
          </ActionButton>
        </>
      ) : null}
    </div>
  );
}
