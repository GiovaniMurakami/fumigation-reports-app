import { FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";
import { BADGE_CLASS, FOCUS_RING } from "../../styles/uiClasses";
import { formatDate } from "../../utils/formatters";
import { normalizeTipoControle } from "../../domain/relatorio";
import { resumoRelatorio } from "./dashboardUtils";

/**
 * Report card linking to `/relatorios/:id`.
 * @param {{ item: object }} props
 */
export function ReportCard({ item }) {
  const tipo = normalizeTipoControle(item.tipoControle) || "Relatório de controle";
  const codigo = item.numeroOs || item.lotes?.[0];
  return (
    <Link
      to={`/relatorios/${item.id}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-separator bg-surface text-label no-underline shadow-card",
        "transition-[transform,box-shadow] duration-200 ease-[var(--ease-standard)] hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none",
        FOCUS_RING,
      )}
    >
      {item.fotos?.[0]?.url ? (
        <img src={item.fotos[0].url} alt="Evidência do serviço" loading="lazy" className="h-40 w-full object-cover" />
      ) : (
        <div className="grid h-40 place-items-center content-center gap-1 bg-tint-soft text-tint">
          <FileText aria-hidden="true" className="size-7" />
          <span className="text-xs font-bold uppercase tracking-wider">BioSafe Pest</span>
        </div>
      )}
      <div className="grid flex-1 gap-2 p-4">
        <div className="flex flex-wrap gap-1.5">
          {codigo ? <span className={cn(BADGE_CLASS, "bg-tint-soft text-tint")}>{codigo}</span> : null}
          {item.empresa ? <span className={BADGE_CLASS}>{item.empresa}</span> : null}
        </div>
        <h3 className="font-display text-base font-semibold leading-snug">{tipo}</h3>
        <p className="line-clamp-2 text-sm text-secondary-label">{resumoRelatorio(item)}</p>
        <footer className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs">
          <span className="text-secondary-label">{formatDate(item.dataTratamento)}</span>
          <b className="font-semibold text-tint">
            Ver relatório <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none">→</span>
          </b>
        </footer>
      </div>
    </Link>
  );
}

/** Responsive grid of report cards. */
export function ReportGrid({ items, className }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((item) => <ReportCard key={item.id} item={item} />)}
    </div>
  );
}
