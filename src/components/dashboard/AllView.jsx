import { Layers } from "lucide-react";
import { useMemo } from "react";
import { useRememberedState } from "../../lib/viewMemory";
import { useDiarios, usePastas, useRefetchOnFocus } from "../../hooks";
import { Button, DailySkeletonList, DateField, EmptyState, Pills } from "../ui";
import {
  buildAllGroup,
  buildAllShare,
  buildOverviewFolders,
  dailyTipoOptions,
  pruneReportSelection,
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
 * "Todos" view: type pills, optional custom period (De/Até), and one consolidated
 * group with every report of the selected type for package sharing (incl. "Sem cliente").
 * Selection is per report: tick whole clients or expand a client to pick specific reports.
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.filters
 * @param {string} props.tipoControle
 * @param {(tipoControle: string) => void} props.onTipoChange
 * @param {boolean} props.canWrite
 * @param {string[]} [props.tiposControle]
 */
export function AllView({ filters, tipoControle, onTipoChange, canWrite, tiposControle }) {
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
  const diarios = useDiarios({ ...queryFilters, tipoControle });
  const pastasQuery = usePastas(filters);
  const share = usePackageShare();
  useRefetchOnFocus(() => Promise.all([
    diarios.refetch({ cancelRefetch: false }),
    pastasQuery.refetch({ cancelRefetch: false }),
  ]));

  const group = useMemo(
    () => buildAllGroup(
      Array.isArray(diarios.data?.dias) ? diarios.data.dias : [],
      tipoControle,
      period,
    ),
    [diarios.data, tipoControle, period],
  );
  const scope = JSON.stringify([filters.lote, filters.dataOs, period.dataInicio, period.dataFim, tipoControle]);
  const [selected, setSelected] = useScopedState(scope, NO_SELECTION, "all.selected");
  const [open, setOpen] = useScopedState(scope, true, "all.open");

  const pastas = pastasQuery.data?.pastas;
  const options = dailyTipoOptions(
    Array.isArray(pastas) ? buildOverviewFolders({ pastas, tiposControle }) : [],
    tipoControle,
  ).map((option) => ({
    ...option,
    disabled: diarios.isPending && option.value !== tipoControle,
    tooltip: option.count == null
      ? `Ver todos os registros de ${option.label}`
      : `${option.count} ${option.label} no filtro atual`,
  }));

  const changeTipo = (next) => {
    share.clearNotice();
    onTipoChange(next);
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
  if (diarios.isError && !diarios.data) {
    body = <QueryError error={diarios.error} onRetry={() => diarios.refetch()} retrying={diarios.isFetching} />;
  } else if (diarios.isPending) {
    body = <DailySkeletonList count={1} />;
  } else if (!group) {
    body = (
      <EmptyState
        icon={<Layers className="size-6" />}
        title={`Nenhum registro de ${tipoControle} encontrado`}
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
        onShare={(action) => share.run(buildAllShare(group, selection, tipoControle), action)}
      />
    );
  }

  return (
    <>
      <Pills
        aria-label="Filtrar por tipo de serviço"
        options={options}
        value={tipoControle}
        onChange={changeTipo}
        size="sm"
      />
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
        title={`${tipoControle} — todos`}
        loading={diarios.isPending}
        total={group?.totalReports ?? (Number(diarios.data?.total) || 0)}
      />
      <ShareNotice notice={share.notice} />
      {body}
    </>
  );
}
