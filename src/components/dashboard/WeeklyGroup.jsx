import { cn } from "../../lib/cn";
import { MUTED_TEXT_CLASS } from "../../styles/uiClasses";
import { Collapsible } from "../ui";
import { buildWeeklyShare, consolidateWeekTipos, weekRangeLabel } from "./dashboardUtils";
import { WeeklyTipoGroup } from "./WeeklyTipoGroup";

/**
 * One week of the "Por semana" view, expanding into its control types.
 * @param {object} props
 * @param {{ weekKey: string, inicio?: string, fim?: string, total: number, empresas?: object[] }} props.semana
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {Set<string>} props.openTipos - `${weekKey}::${tipoControle}` keys
 * @param {(tipoKey: string) => void} props.onToggleTipo
 * @param {ReturnType<import("./usePackageShare").usePackageShare>} props.share
 */
export function WeeklyGroup({ semana, open, onOpenChange, openTipos, onToggleTipo, share }) {
  const tipos = consolidateWeekTipos(semana);
  return (
    <section className={cn("rounded-lg border bg-surface shadow-card transition-colors duration-200", open ? "border-tint/30" : "border-separator")}>
      <Collapsible
        open={open}
        onOpenChange={onOpenChange}
        triggerClassName="px-4 py-3.5 sm:px-5"
        contentClassName="grid gap-2.5 border-t border-separator px-4 py-4 sm:px-5"
        trigger={(
          <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="grid gap-0.5">
              <b className="font-display text-base font-semibold">{weekRangeLabel(semana.inicio, semana.fim)}</b>
              <span className="text-xs font-semibold text-tertiary-label">{semana.weekKey}</span>
            </span>
            <span className="text-sm text-secondary-label">
              {semana.total} serviço{semana.total !== 1 && "s"}
            </span>
          </span>
        )}
      >
        {tipos.length === 0 ? (
          <p className={MUTED_TEXT_CLASS}>Nenhum serviço nesta semana.</p>
        ) : tipos.map((tipo) => {
          const descriptor = buildWeeklyShare(semana, tipo);
          return (
            <WeeklyTipoGroup
              key={descriptor.key}
              tipo={tipo}
              open={openTipos.has(descriptor.key)}
              onOpenChange={() => onToggleTipo(descriptor.key)}
              pendingAction={share.pending?.key === descriptor.key ? share.pending.action : null}
              copied={share.copiedKey === descriptor.key}
              onShare={(action) => share.run(descriptor, action)}
            />
          );
        })}
      </Collapsible>
    </section>
  );
}
