import { CalendarDays, Wind } from "lucide-react";
import { cn } from "../../../lib/cn";
import { BADGE_CLASS, PAGE_TITLE_CLASS } from "../../../styles/uiClasses";
import { formatDate } from "../../../utils/formatters";
import { InfoTip } from "../../ui";
import { AERACAO_TOOLTIP, aeracaoStatus, tipoLabel } from "./reportDetailUtils";

/**
 * Title block: O.S./company/type chips, title, treatment date and aeration badge.
 * @param {{ item: object, actions?: React.ReactNode }} props - `actions` renders on the right
 */
export function ReportHeader({ item, actions }) {
  const tipo = tipoLabel(item);
  const aeracao = aeracaoStatus(item);
  const identificador = item.numeroOs || item.lotes?.[0];
  return (
    <div className="flex flex-col gap-5 pb-7 pt-6 sm:pt-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="grid min-w-0 gap-3">
        <ul className="flex flex-wrap gap-1.5" aria-label="Identificação rápida">
          {identificador ? (
            <li className={cn(BADGE_CLASS, "bg-tint-soft px-2.5 py-1 text-xs text-tint")}>{identificador}</li>
          ) : null}
          {item.empresa ? <li className={cn(BADGE_CLASS, "px-2.5 py-1 text-xs")}>{item.empresa}</li> : null}
          {tipo ? <li className={cn(BADGE_CLASS, "px-2.5 py-1 text-xs")}>{tipo}</li> : null}
        </ul>
        <h1 className={PAGE_TITLE_CLASS}>{tipo || "Relatório de controle"}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-secondary-label">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-4" />
            {formatDate(item.dataTratamento)}
          </span>
          {aeracao ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                aeracao.aerado ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
              )}
            >
              <Wind aria-hidden="true" className="size-3.5" />
              {aeracao.aerado
                ? `Aerado${aeracao.data ? ` · ${formatDate(aeracao.data)}` : ""}`
                : "Aeração pendente"}
              <InfoTip content={AERACAO_TOOLTIP} label="O que é aeração?" />
            </span>
          ) : null}
        </div>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
