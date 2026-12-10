import { Search } from "lucide-react";
import { cn } from "../../lib/cn";
import { INPUT_CLASS } from "../../styles/uiClasses";
import { Button, DateField, FieldShell } from "../ui";

/**
 * Search + "Data da O.S." filters. Values are applied only on submit.
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.draft
 * @param {(patch: Partial<{ lote: string, dataOs: string }>) => void} props.onDraftChange
 * @param {() => void} props.onSubmit
 * @param {() => void} props.onClear
 * @param {boolean} props.hasActiveFilters - shows "Limpar"
 */
export function DashboardFilters({ draft, onDraftChange, onSubmit, onClear, hasActiveFilters }) {
  return (
    <form
      role="search"
      className="grid gap-4 rounded-lg border border-separator bg-surface p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_minmax(180px,240px)_auto] sm:items-end sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <FieldShell label="Busca">
        {({ labelId: _labelId, ...control }) => (
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-tertiary-label" />
            <input
              {...control}
              type="search"
              value={draft.lote}
              onChange={(event) => onDraftChange({ lote: event.target.value })}
              placeholder="O.S., cliente, lote..."
              aria-label="Buscar relatórios"
              className={cn(INPUT_CLASS, "pl-10")}
            />
          </div>
        )}
      </FieldShell>
      <DateField
        label="Data da O.S."
        tooltip="Mostra só os serviços com esta data na ordem de serviço."
        value={draft.dataOs}
        onChange={(dataOs) => onDraftChange({ dataOs })}
      />
      <div className="flex gap-2 sm:justify-end">
        {hasActiveFilters ? (
          <Button variant="secondary" onClick={onClear}>Limpar</Button>
        ) : null}
        <Button type="submit" className="max-sm:flex-1">Buscar</Button>
      </div>
    </form>
  );
}
