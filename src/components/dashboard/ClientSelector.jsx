import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";
import { LINK_CLASS } from "../../styles/uiClasses";
import { Checkbox } from "../ui";
import { dailyUnit } from "./dashboardUtils";

/**
 * Client checkboxes of a day with "Selecionar todos os clientes".
 * @param {object} props
 * @param {Array<{ chave: string, label: string, total: number, itens: object[] }>} props.clientes
 * @param {string[]} props.selected - selected `chave`s
 * @param {(selected: string[]) => void} props.onChange
 * @param {string} props.tipoControle - for unit labels
 * @param {React.ReactNode} [props.actions] - rendered next to "select all"
 */
export function ClientSelector({ clientes, selected, onChange, tipoControle, actions }) {
  const marcados = new Set(selected);
  const todos = clientes.length > 0 && clientes.every((bucket) => marcados.has(bucket.chave));
  const algum = clientes.some((bucket) => marcados.has(bucket.chave));
  const qtdSelecionada = clientes
    .filter((bucket) => marcados.has(bucket.chave))
    .reduce((sum, bucket) => sum + (Number(bucket.total) || 0), 0);

  const toggle = (chave) => {
    const next = new Set(marcados);
    if (next.has(chave)) next.delete(chave);
    else next.add(chave);
    onChange([...next]);
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Checkbox
          label="Selecionar todos os clientes"
          checked={todos ? true : algum ? "indeterminate" : false}
          onCheckedChange={(checked) => onChange(checked && !todos ? clientes.map((bucket) => bucket.chave) : [])}
        />
        {actions}
      </div>
      {marcados.size > 0 ? (
        <p className="animate-fade-in text-sm text-secondary-label motion-reduce:animate-none" aria-live="polite">
          {marcados.size} cliente{marcados.size !== 1 && "s"} · {qtdSelecionada} {dailyUnit(tipoControle, qtdSelecionada)}
        </p>
      ) : null}
      <div role="group" aria-label="Clientes do dia" className="grid gap-2 sm:grid-cols-2">
        {clientes.map((bucket) => {
          const marcado = marcados.has(bucket.chave);
          const primeiro = bucket.itens[0];
          return (
            <div
              key={bucket.chave}
              className={cn(
                "flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 transition-[background-color,border-color] duration-150",
                marcado ? "border-tint/40 bg-tint-soft" : "border-separator bg-surface-muted",
              )}
            >
              <Checkbox
                label={bucket.label}
                description={`${bucket.total} ${dailyUnit(tipoControle, bucket.total)}`}
                checked={marcado}
                onCheckedChange={() => toggle(bucket.chave)}
                className="min-w-0"
              />
              {primeiro?.id ? (
                <Link
                  to={`/relatorios/${primeiro.id}`}
                  className={cn(LINK_CLASS, "shrink-0 text-sm")}
                  aria-label={`Ver relatório de ${bucket.label}`}
                >
                  Ver
                </Link>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
