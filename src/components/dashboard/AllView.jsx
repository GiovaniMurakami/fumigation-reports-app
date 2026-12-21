import { Layers } from "lucide-react";
import { useRememberedState } from "../../lib/viewMemory";
import { useDiariosDeTipos, usePastas, useRefetchOnFocus } from "../../hooks";
import { Button, DailySkeletonList, DateField, EmptyState, Pills } from "../ui";
import {
  buildAllGroup,
  buildAllShare,
  buildOverviewFolders,
  dailyTipoOptions,
  mergeDiasDeTipos,
  pruneReportSelection,
  tiposLabel,
} from "./dashboardUtils";
import { DailyGroup } from "./DailyGroup";
import { QueryError } from "./QueryError";
import { SectionHeader } from "./SectionHeader";
import { ShareNotice } from "./ShareNotice";
import { usePackageShare } from "./usePackageShare";
import { useScopedState } from "./useScopedState";

const NO_SELECTION = [];
const EMPTY_PERIOD = { dataInicio: "", dataFim: "" };

/**
 * "Todos" view: type pills (several can be combined), optional custom period (De/Até), and one
 * consolidated group with every report of the selected types for package sharing (incl. "Sem cliente").
 * Selection is per report: tick whole clients or expand a client to pick specific reports.
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.filters
 * @param {string} props.tipoControle
 * @param {(tipoControle: string) => void} props.onTipoChange
 * @param {boolean} props.canWrite
 * @param {string[]} [props.tiposControle]
 */
export function AllView({ filters, tipoControle, onTipoChange, canWrite, tiposControle }) {
  const [tiposExtras, setTipos] = useRememberedState("all.tipos", []);
  const tipos = tiposExtras.length > 1 ? tiposExtras : [tipoControle];
  const label = tiposLabel(tipos);
  const [periodDraft, setPeriodDraft] = useRememberedState("all.periodDraft", EMPTY_PERIOD);
  const [period, setPeriod] = useRememberedState("all.period", EMPTY_PERIOD);
  const periodError = periodDraft.dataInicio && periodDraft.dataFim && periodDraft.dataFim < periodDraft.dataInicio
    ? "A data final precisa ser igual ou posterior à inicial."
    : "";

  const queryFilters = {
    ...filters,
    dataInicio: period.dataInicio,
    dataFim: period.dataFim,
  };
  const diarios = useDiariosDeTipos(queryFilters, tipos);
  const pastasQuery = usePastas(filters);
  const share = usePackageShare();
  useRefetchOnFocus(() => Promise.all([
    diarios.refetch({ cancelRefetch: false }),
    pastasQuery.refetch({ cancelRefetch: false }),
  ]));

  const group = buildAllGroup(
    mergeDiasDeTipos(diarios.results.map((result) => result.data), tipos),
    label,
    period,
  );
  const scope = JSON.stringify([filters.lote, filters.dataOs, period.dataInicio, period.dataFim, label]);
  const [selected, setSelected] = useScopedState(scope, NO_SELECTION, "all.selected");
  const [open, setOpen] = useScopedState(scope, true, "all.open");

  const pastas = pastasQuery.data?.pastas;
  const options = dailyTipoOptions(
    Array.isArray(pastas) ? buildOverviewFolders({ pastas, tiposControle }) : [],
    tipoControle,
  ).map((option) => ({
    ...option,
    disabled: diarios.isPending && !tipos.includes(option.value),
    tooltip: tipos.includes(option.value)
      ? (tipos.length > 1 ? `Remover ${option.label} do pacote` : `${option.label} selecionado`)
      : `Incluir ${option.label} no pacote`,
  }));

  const toggleTipo = (valor) => {
    const marcados = tipos.includes(valor) ? tipos.filter((tipo) => tipo !== valor) : [...tipos, valor];
    if (!marcados.length) return;
    const ordem = options.map((option) => option.value);
    const proximos = [...marcados].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b));
    share.clearNotice();
    setTipos(proximos);
    if (!proximos.includes(tipoControle)) onTipoChange(proximos[0]);
  };

  const applyPeriod = () => {
    if (periodError) return;
    share.clearNotice();
    setPeriod({
      dataInicio: periodDraft.dataInicio,
      dataFim: periodDraft.dataFim,
    });
  };

  const clearPeriod = () => {
    share.clearNotice();
    setPeriodDraft(EMPTY_PERIOD);
    setPeriod(EMPTY_PERIOD);
  };

  const hasPeriod = Boolean(period.dataInicio || period.dataFim);
  const selection = group ? pruneReportSelection(selected, group.clientes) : [];

  let body;
  if (diarios.isError && !diarios.hasAllData) {
    body = <QueryError error={diarios.error} onRetry={() => diarios.refetch()} retrying={diarios.isFetching} />;
  } else if (diarios.isPending) {
    body = <DailySkeletonList count={1} />;
  } else if (!group) {
    body = (
      <EmptyState
        icon={<Layers className="size-6" />}
        title={`Nenhum registro de ${label} encontrado`}
        description={hasPeriod
          ? "Não há registros deste tipo no período. Ajuste as datas ou limpe o período."
          : "Não há registros deste tipo no filtro. Escolha outro tipo, ajuste a data ou a busca."}
      />
    );
  } else {
    const pending = share.pending?.key === `${group.weekKey}::sel` ? share.pending.action : null;
    body = (
      <DailyGroup
        group={group}
        open={open}
        onOpenChange={setOpen}
        selected={selection}
        onSelectedChange={setSelected}
        selectionMode="reports"
        canWrite={canWrite}
        pendingAction={pending}
        copied={share.copiedKey === `${group.weekKey}::sel`}
        onShare={(action) => share.run(buildAllShare(group, selection, label, tipos), action)}
      />
    );
  }

  return (
    <>
      <div className="grid gap-1.5">
        <Pills
          aria-label="Tipos de serviço do pacote"
          options={options}
          value={tipos}
          onChange={toggleTipo}
          multiple
          size="sm"
        />
        <p className="text-xs text-secondary-label">Toque em mais de um tipo para juntar no mesmo pacote.</p>
      </div>
      <form
        className="grid gap-3 rounded-lg border border-separator bg-surface p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          applyPeriod();
        }}
      >
        <DateField
          label="De"
          tooltip="Início do período (data do tratamento)."
          value={periodDraft.dataInicio}
          onChange={(dataInicio) => setPeriodDraft((atual) => ({ ...atual, dataInicio }))}
        />
        <DateField
          label="Até"
          tooltip="Fim do período (data do tratamento)."
          value={periodDraft.dataFim}
          onChange={(dataFim) => setPeriodDraft((atual) => ({ ...atual, dataFim }))}
          error={periodError || undefined}
        />
        <div className="flex gap-2 sm:justify-end">
          {hasPeriod || periodDraft.dataInicio || periodDraft.dataFim ? (
            <Button type="button" variant="secondary" onClick={clearPeriod}>Limpar período</Button>
          ) : null}
          <Button type="submit" className="max-sm:flex-1" disabled={Boolean(periodError)}>Aplicar período</Button>
        </div>
      </form>
      <SectionHeader
        title={`${label} — todos`}
        loading={diarios.isPending}
        total={group?.totalReports ?? 0}
      />
      <ShareNotice notice={share.notice} />
      {body}
    </>
  );
}
