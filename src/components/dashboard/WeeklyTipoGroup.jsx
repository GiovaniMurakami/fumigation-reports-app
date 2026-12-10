import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { Collapsible } from "../ui";
import { PackageShareActions } from "./PackageShareActions";

/**
 * One control type inside a week: total, package actions and O.S. chips.
 * @param {object} props
 * @param {{ tipoControle: string, total: number, itens: Array<{ id: string, numeroOs?: string }> }} props.tipo
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {"copy"|"whatsapp"|"revoke"|null} [props.pendingAction]
 * @param {boolean} [props.copied]
 * @param {(action: "copy"|"whatsapp"|"revoke") => void} props.onShare
 */
export function WeeklyTipoGroup({ tipo, open, onOpenChange, pendingAction, copied, onShare }) {
  return (
    <article className={cn("rounded-md border transition-colors duration-200", open ? "border-tint/30 bg-surface" : "border-separator bg-surface-muted")}>
      <Collapsible
        open={open}
        onOpenChange={onOpenChange}
        triggerClassName="px-3.5 py-3"
        contentClassName="grid gap-3 border-t border-separator px-3.5 py-3"
        trigger={(
          <span className="flex items-center justify-between gap-3">
            <b className="text-sm font-semibold">{tipo.tipoControle}</b>
            <span className="rounded-full bg-tint-soft px-2 text-xs font-bold leading-5 text-tint tabular-nums">{tipo.total}</span>
          </span>
        )}
      >
        <PackageShareActions
          copyLabel="Copiar link do pacote"
          pendingAction={pendingAction}
          copied={copied}
          disabledReason={tipo.itens.length ? "" : "Nenhum relatório neste tipo"}
          onCopy={() => onShare("copy")}
          onWhatsApp={() => onShare("whatsapp")}
          onRevoke={() => onShare("revoke")}
        />
        <ul className="flex flex-wrap gap-2" aria-label={`Ordens de serviço de ${tipo.tipoControle}`}>
          {tipo.itens.map((item) => (
            <li key={item.id}>
              <Link
                to={`/relatorios/${item.id}`}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-sm font-semibold text-label no-underline transition-[border-color,background-color] duration-150 hover:border-tint hover:bg-tint-soft",
                  FOCUS_RING,
                )}
              >
                <span>{item.numeroOs || item.id}</span>
                <small className="text-xs font-bold text-tint">Abrir</small>
              </Link>
            </li>
          ))}
        </ul>
      </Collapsible>
    </article>
  );
}
