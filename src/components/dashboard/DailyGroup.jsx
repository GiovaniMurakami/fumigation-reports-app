import { cn } from "../../lib/cn";
import { Collapsible } from "../ui";
import { ClientSelector } from "./ClientSelector";
import { dailyUnit } from "./dashboardUtils";
import { PackageShareActions } from "./PackageShareActions";
import { ReportSelector } from "./ReportSelector";

/**
 * One day of the "Por dia" view: collapsible client list with package actions.
 * @param {object} props
 * @param {ReturnType<import("./dashboardUtils").buildDailyGroups>[number]} props.group
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {string[]} props.selected
 * @param {(selected: string[]) => void} props.onSelectedChange
 * @param {boolean} props.canWrite - package actions are only for writers
 * @param {"copy"|"whatsapp"|"revoke"|null} [props.pendingAction]
 * @param {boolean} [props.copied]
 * @param {(action: "copy"|"whatsapp"|"revoke") => void} props.onShare
 * @param {"clients"|"reports"} [props.selectionMode="clients"] - `selected` holds client keys or report ids
 */
export function DailyGroup({ group, open, onOpenChange, selected, onSelectedChange, canWrite, pendingAction, copied, onShare, selectionMode = "clients" }) {
  const { tipoControle, clientes, totalReports } = group;
  const byReport = selectionMode === "reports";
  const Selector = byReport ? ReportSelector : ClientSelector;
  return (
    <section className={cn("rounded-lg border bg-surface shadow-card transition-colors duration-200", open ? "border-tint/30" : "border-separator")}>
      <Collapsible
        open={open}
        onOpenChange={onOpenChange}
        triggerClassName="px-4 py-3.5 sm:px-5"
        contentClassName="grid gap-3 border-t border-separator px-4 py-4 sm:px-5"
        trigger={(
          <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="grid gap-0.5">
              <b className="font-display text-base font-semibold">{group.label}</b>
              <span className="text-xs font-semibold text-tint">{tipoControle}</span>
            </span>
            <span className="text-sm text-secondary-label">
              {totalReports} {dailyUnit(tipoControle, totalReports)} · {clientes.length} cliente{clientes.length !== 1 && "s"}
            </span>
          </span>
        )}
      >
        <Selector
          clientes={clientes}
          selected={selected}
          onChange={onSelectedChange}
          tipoControle={tipoControle}
          actions={canWrite ? (
            <PackageShareActions
              pendingAction={pendingAction}
              copied={copied}
              disabledReason={selected.length ? "" : `Selecione ao menos um ${byReport ? dailyUnit(tipoControle, 1) : "cliente"}`}
              onCopy={() => onShare("copy")}
              onWhatsApp={() => onShare("whatsapp")}
              onRevoke={() => onShare("revoke")}
            />
          ) : null}
        />
      </Collapsible>
    </section>
  );
}
