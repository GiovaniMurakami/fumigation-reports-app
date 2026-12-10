import { Package, RotateCw, Search } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useEstoqueDisponivel } from "../hooks";
import { cn } from "../lib/cn";
import { matchesQuery } from "../lib/options";
import { FOCUS_RING, HINT_CLASS, INPUT_CLASS, POPOVER_SURFACE_CLASS } from "../styles/uiClasses";
import { Button, InlineAlert, Spinner } from "./ui";

const MAX_RESULTS = 12;

const formatQuantidade = (item) =>
  `${Number(item.quantidade).toLocaleString("pt-BR")} ${item.unidade || "kg"}`.trim();

/**
 * Picks a lot from the available Galpex stock (`useEstoqueDisponivel`).
 * `onPick(item)` receives `{ id, lote, quantidade, unidade, produto, ... }`.
 * @param {{ onPick: (item: object) => void, disabled?: boolean, className?: string }} props
 */
export function StockLotPicker({ onPick, disabled = false, className }) {
  const panelId = `stock${useId().replace(/[^\w-]/g, "")}`;
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState("");
  const { data: itens = [], isPending, isError, error, refetch, isFetching } = useEstoqueDisponivel();

  const filtrados = useMemo(
    () => itens
      .filter((item) => matchesQuery({ label: `${item.lote} ${item.produto || ""}` }, termo))
      .slice(0, MAX_RESULTS),
    [itens, termo],
  );

  if (isPending) {
    return (
      <div className={cn("inline-flex items-center gap-2 text-sm text-secondary-label", className)}>
        <Spinner size="sm" label="Carregando estoque" />
        <span aria-hidden="true">Carregando estoque…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={className}>
        <InlineAlert
          tone="warning"
          title="Estoque indisponível"
          action={(
            <Button variant="ghost" size="sm" loading={isFetching} iconLeft={<RotateCw className="size-4" />} onClick={() => refetch()}>
              Tentar de novo
            </Button>
          )}
        >
          {error?.message || "Não foi possível carregar o estoque."}
        </InlineAlert>
      </div>
    );
  }

  if (!itens.length) {
    return (
      <p className={cn(HINT_CLASS, className)}>
        Nenhum lote disponível no estoque Galpex (ou integração não configurada).
      </p>
    );
  }

  return (
    <div className={cn("relative grid justify-items-end gap-2", className)}>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        iconLeft={<Package className="size-4" />}
        aria-expanded={aberto}
        aria-controls={aberto ? panelId : undefined}
        onClick={() => setAberto((value) => !value)}
      >
        {aberto ? "Ocultar estoque" : "Selecionar do estoque"}
      </Button>
      {aberto ? (
        <div
          id={panelId}
          data-state="open"
          className={cn(POPOVER_SURFACE_CLASS, "absolute right-0 top-[calc(100%+6px)] z-30 grid w-[min(380px,calc(100vw-2rem))] gap-2 p-2")}
        >
          <label className="relative block">
            <span className="sr-only">Buscar lote ou produto no estoque</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tertiary-label" />
            <input
              type="search"
              autoFocus
              value={termo}
              onChange={(event) => setTermo(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setAberto(false);
                }
              }}
              placeholder="Buscar lote ou produto"
              className={cn(INPUT_CLASS, "pl-9")}
            />
          </label>
          <ul className="grid max-h-72 gap-0.5 overflow-y-auto overscroll-contain" aria-label="Lotes em estoque">
            {filtrados.map((item) => (
              <li key={item.id ?? item.lote}>
                <button
                  type="button"
                  onClick={() => {
                    onPick?.(item);
                    setAberto(false);
                    setTermo("");
                  }}
                  className={cn(
                    "grid w-full gap-0.5 rounded-sm border-0 bg-transparent px-3 py-2 text-left hover:bg-fill",
                    FOCUS_RING,
                  )}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm font-semibold text-label">{item.lote}</span>
                    <span className="shrink-0 text-xs font-semibold text-tint">{formatQuantidade(item)}</span>
                  </span>
                  {item.produto ? <span className="truncate text-xs text-secondary-label">{item.produto}</span> : null}
                </button>
              </li>
            ))}
            {!filtrados.length ? (
              <li className="px-3 py-5 text-center text-sm text-secondary-label">Nenhum resultado.</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
