import { CalendarRange } from "lucide-react";
import { useMemo } from "react";
import { usePastas, useRefetchOnFocus, useSemanais } from "../../hooks";
import { EmptyState, Pills, WeeklySkeletonList } from "../ui";
import {
  buildOverviewFolders,
  buildWeeklyGroups,
  buildWeeklyShare,
  dailyTipoOptions,
  pruneSelection,
  weeklyTotal,
} from "./dashboardUtils";
import { DailyGroup } from "./DailyGroup";
import { QueryError } from "./QueryError";
import { SectionHeader } from "./SectionHeader";
import { ShareNotice } from "./ShareNotice";
import { usePackageShare } from "./usePackageShare";
import { toggleInSet, useScopedState } from "./useScopedState";

const NO_SELECTION = {};

/**
 * "Por semana" view: same pattern as "Por dia" — type pills, one collapsible
 * group per week with client selection and package sharing.
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.filters
 * @param {string} props.tipoControle
 * @param {(tipoControle: string) => void} props.onTipoChange
 * @param {boolean} props.canWrite
 * @param {string[]} [props.tiposControle]
 */
export function WeeklyView({ filters, tipoControle, onTipoChange, canWrite, tiposControle }) {
  const query = useSemanais(filters);
  const pastasQuery = usePastas(filters);
  const share = usePackageShare();
  useRefetchOnFocus(() => Promise.all([
    query.refetch({ cancelRefetch: false }),
    pastasQuery.refetch({ cancelRefetch: false }),
  ]));

  const groups = useMemo(
    () => buildWeeklyGroups(Array.isArray(query.data?.semanas) ? query.data.semanas : [], tipoControle),
    [query.data, tipoControle],
  );
  const firstWeek = useMemo(() => new Set(groups.slice(0, 1).map((group) => group.key)), [groups]);
  const scope = JSON.stringify([filters.lote, filters.dataOs, tipoControle]);
  const [expanded, setExpanded] = useScopedState(scope, firstWeek, "weekly.expanded");
  const [selection, setSelection] = useScopedState(scope, NO_SELECTION, "weekly.selection");

  const pastas = pastasQuery.data?.pastas;
  const options = dailyTipoOptions(
    Array.isArray(pastas) ? buildOverviewFolders({ pastas, tiposControle }) : [],
    tipoControle,
  ).map((option) => ({
    ...option,
    disabled: query.isPending && option.value !== tipoControle,
    tooltip: option.count == null
      ? `Ver ${option.label} agrupado por semana`
      : `${option.count} ${option.label} no filtro atual`,
  }));

  const changeTipo = (next) => {
    share.clearNotice();
    onTipoChange(next);
  };

  let body;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  } else if (query.isPending) {
    body = <WeeklySkeletonList count={3} />;
  } else if (!groups.length) {
    body = (
      <EmptyState
        icon={<CalendarRange className="size-6" />}
        title={`Nenhum registro de ${tipoControle} encontrado`}
        description="Não há registros deste tipo no filtro. Escolha outro tipo, ajuste a data ou a busca."
      />
    );
  } else {
    body = (
      <div className="grid gap-3">
        {groups.map((group) => {
          const selected = pruneSelection(selection[group.key], group.clientes);
          const pending = share.pending?.key === `${group.weekKey}::sel` ? share.pending.action : null;
          return (
            <DailyGroup
              key={group.key}
              group={group}
              open={expanded.has(group.key)}
              onOpenChange={() => setExpanded((atual) => toggleInSet(atual, group.key))}
              selected={selected}
              onSelectedChange={(next) => setSelection((atual) => ({ ...atual, [group.key]: next }))}
              canWrite={canWrite}
              pendingAction={pending}
              copied={share.copiedKey === `${group.weekKey}::sel`}
              onShare={(action) => share.run(buildWeeklyShare(group, selected, tipoControle), action)}
            />
          );
        })}
      </div>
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
      <SectionHeader title={`${tipoControle} por semana`} loading={query.isPending} total={weeklyTotal(groups)} />
      <ShareNotice notice={share.notice} />
      {body}
    </>
  );
}
