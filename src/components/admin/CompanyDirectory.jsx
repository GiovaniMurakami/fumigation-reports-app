import { Building2, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "../../lib/cn";
import { normalizeText } from "../../lib/options";
import { CARD_CLASS, FOCUS_RING, INPUT_CLASS } from "../../styles/uiClasses";
import { Skeleton } from "../ui";

/**
 * Searchable company list.
 * @param {object} props
 * @param {Array<{ id: string, nome: string, unidades?: string[] }>} props.empresas
 * @param {string} props.selectedId
 * @param {(empresa: object) => void} props.onSelect
 * @param {boolean} [props.loading]
 */
export function CompanyDirectory({ empresas = [], selectedId, onSelect, loading = false }) {
  const [busca, setBusca] = useState("");
  const filtradas = useMemo(() => {
    const termo = normalizeText(busca);
    if (!termo) return empresas;
    return empresas.filter((empresa) => normalizeText(empresa.nome).includes(termo));
  }, [empresas, busca]);

  return (
    <aside className={cn(CARD_CLASS, "grid content-start gap-3 p-3 sm:p-4")} aria-label="Empresas cadastradas">
      <label className="relative block">
        <span className="sr-only">Buscar empresa</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tertiary-label" />
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Buscar empresa…"
          className={cn(INPUT_CLASS, "pl-9")}
        />
      </label>
      {loading ? (
        <div className="grid gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-14 w-full rounded-md" />)}
        </div>
      ) : filtradas.length ? (
        <ul className="grid max-h-[60vh] gap-1 overflow-y-auto pr-1">
          {filtradas.map((empresa) => {
            const active = empresa.id === selectedId;
            const unidades = empresa.unidades?.length || 0;
            return (
              <li key={empresa.id}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => onSelect(empresa)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors duration-150",
                    active ? "border-tint/40 bg-tint-soft" : "border-transparent hover:bg-fill",
                    FOCUS_RING,
                  )}
                >
                  <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-md", active ? "bg-tint text-on-tint" : "bg-surface-muted text-secondary-label")}>
                    <Building2 className="size-4" />
                  </span>
                  <span className="grid min-w-0">
                    <b className="truncate text-sm font-semibold text-label">{empresa.nome}</b>
                    <span className="text-xs text-secondary-label">{unidades} unidade{unidades !== 1 ? "s" : ""}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed border-line p-3 text-center text-sm text-secondary-label">Nenhuma empresa encontrada.</p>
      )}
    </aside>
  );
}
