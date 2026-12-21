import { ChevronDown } from "lucide-react";
import { useRememberedState } from "../../lib/viewMemory";
import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";
import { LINK_CLASS } from "../../styles/uiClasses";
import { formatDateOnly } from "../../utils/formatters";
import { Checkbox } from "../ui";
import { dailyUnit, reportIdsOf } from "./dashboardUtils";

const idsOf = (bucket) => (bucket.itens || []).map((item) => item?.id).filter(Boolean);

const reportLabel = (item) => (item.numeroOs ? `O.S. ${item.numeroOs}` : `Registro ${String(item.id).slice(0, 8)}`);

/**
 * Selection by report: every client can be ticked as a whole or expanded to pick
 * individual reports. `selected` holds report ids.
 * @param {object} props
 * @param {Array<{ chave: string, label: string, total: number, itens: object[] }>} props.clientes
 * @param {string[]} props.selected - selected report ids
 * @param {(selected: string[]) => void} props.onChange
 * @param {string} props.tipoControle - for unit labels
 * @param {React.ReactNode} [props.actions] - rendered next to "select all"
 */
export function ReportSelector({ clientes, selected, onChange, tipoControle, actions }) {
  const [abertos, setAbertos] = useRememberedState("all.clientesAbertos", () => new Set());
  const marcados = new Set(selected);
  const todosIds = reportIdsOf(clientes);
  const todos = todosIds.length > 0 && todosIds.every((id) => marcados.has(id));
  const algum = todosIds.some((id) => marcados.has(id));
  const clientesComSelecao = clientes.filter((bucket) => idsOf(bucket).some((id) => marcados.has(id))).length;
  const todosAbertos = clientes.length > 0 && clientes.every((bucket) => abertos.has(bucket.chave));

  const commit = (next) => onChange([...next]);

  const toggleCliente = (bucket) => {
    const ids = idsOf(bucket);
    const next = new Set(marcados);
    if (ids.every((id) => next.has(id))) ids.forEach((id) => next.delete(id));
    else ids.forEach((id) => next.add(id));
    commit(next);
  };

  const toggleItem = (id) => {
    const next = new Set(marcados);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    commit(next);
  };

  const toggleAberto = (chave) => {
    const next = new Set(abertos);
    if (next.has(chave)) next.delete(chave);
    else next.add(chave);
    setAbertos(next);
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox
          label={`Selecionar todos os ${dailyUnit(tipoControle, 2)}`}
          checked={todos ? true : algum ? "indeterminate" : false}
          onCheckedChange={(checked) => onChange(checked && !todos ? todosIds : [])}
        />
        {actions}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-secondary-label" aria-live="polite">
          {marcados.size > 0
            ? `${marcados.size} ${dailyUnit(tipoControle, marcados.size)} · ${clientesComSelecao} cliente${clientesComSelecao !== 1 ? "s" : ""}`
            : "Marque clientes inteiros ou abra um cliente para escolher relatórios específicos."}
        </p>
        {clientes.length > 1 ? (
          <button
            type="button"
            className={cn(LINK_CLASS, "text-sm")}
            onClick={() => setAbertos(todosAbertos ? new Set() : new Set(clientes.map((bucket) => bucket.chave)))}
          >
            {todosAbertos ? "Recolher todos" : "Expandir todos"}
          </button>
        ) : null}
      </div>
      <div role="group" aria-label="Clientes e relatórios" className="grid gap-2">
        {clientes.map((bucket) => {
          const ids = idsOf(bucket);
          const qtd = ids.filter((id) => marcados.has(id)).length;
          const inteiro = ids.length > 0 && qtd === ids.length;
          const aberto = abertos.has(bucket.chave);
          const painelId = `relatorios-${bucket.chave}`.replace(/\s+/g, "-");
          return (
            <div
              key={bucket.chave}
              className={cn(
                "rounded-md border transition-[background-color,border-color] duration-150",
                qtd > 0 ? "border-tint/40 bg-tint-soft" : "border-separator bg-surface-muted",
              )}
            >
              <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <Checkbox
                  label={bucket.label}
                  description={qtd > 0 && !inteiro
                    ? `${qtd} de ${ids.length} ${dailyUnit(tipoControle, ids.length)}`
                    : `${ids.length} ${dailyUnit(tipoControle, ids.length)}`}
                  checked={inteiro ? true : qtd > 0 ? "indeterminate" : false}
                  onCheckedChange={() => toggleCliente(bucket)}
                  className="min-w-0"
                />
                <button
                  type="button"
                  className={cn(LINK_CLASS, "inline-flex shrink-0 items-center gap-1 text-sm")}
                  aria-expanded={aberto}
                  aria-controls={painelId}
                  aria-label={`${aberto ? "Ocultar" : "Ver"} relatórios de ${bucket.label}`}
                  onClick={() => toggleAberto(bucket.chave)}
                >
                  {aberto ? "Ocultar" : "Relatórios"}
                  <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-150", aberto && "rotate-180")} />
                </button>
              </div>
              {aberto ? (
                <ul id={painelId} className="grid gap-1 border-t border-separator px-3 py-2">
                  {(bucket.itens || []).filter((item) => item?.id).map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-1">
                      <Checkbox
                        label={reportLabel(item)}
                        description={[item.tipoControle, item.dataTratamento ? formatDateOnly(item.dataTratamento) : ""]
                          .filter(Boolean)
                          .join(" · ") || undefined}
                        checked={marcados.has(item.id)}
                        onCheckedChange={() => toggleItem(item.id)}
                        className="min-w-0"
                        aria-label={`${reportLabel(item)} de ${bucket.label}`}
                      />
                      <Link
                        to={`/relatorios/${item.id}`}
                        className={cn(LINK_CLASS, "shrink-0 text-sm")}
                        aria-label={`Ver ${reportLabel(item)} de ${bucket.label}`}
                      >
                        Ver
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
