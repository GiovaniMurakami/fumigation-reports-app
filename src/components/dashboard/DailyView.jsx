import { CalendarX } from "lucide-react";
import { useMemo } from "react";
import { useDiarios, usePastas, useRefetchOnFocus } from "../../hooks";
import { DailySkeletonList, EmptyState, Pills } from "../ui";
import { DailyGroup } from "./DailyGroup";
import {
  buildDailyGroups,
  buildDailyShare,
  buildOverviewFolders,
  dailyTipoOptions,
  dailyTotal,
  pruneSelection,
} from "./dashboardUtils";
import { QueryError } from "./QueryError";
import { SectionHeader } from "./SectionHeader";
import { ShareNotice } from "./ShareNotice";
import { usePackageShare } from "./usePackageShare";
import { toggleInSet, useScopedState } from "./useScopedState";

const NO_SELECTION = {};

/**
 * "Por dia" view: type pills (counts from the folder aggregate, filtered by
 * access), one collapsible group per day with client selection and package sharing.
 * Expanded days and selected clients survive refetches of the same filters/type.
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.filters
 * @param {string} props.tipoControle - selected type (default Carregamento)
 * @param {(tipoControle: string) => void} props.onTipoChange
 * @param {boolean} props.canWrite
 * @param {string[]} [props.tiposControle] - user's allowed types (empty = all)
 */
export function DailyView({ filters, tipoControle, onTipoChange, canWrite, tiposControle }) {
  const diarios = useDiarios({ ...filters, tipoControle });
  const pastasQuery = usePastas(filters);
  const share = usePackageShare();
  useRefetchOnFocus(() => Promise.all([
    diarios.refetch({ cancelRefetch: false }),
    pastasQuery.refetch({ cancelRefetch: false }),
  ]));

  const groups = useMemo(
    () => buildDailyGroups(Array.isArray(diarios.data?.dias) ? diarios.data.dias : [], tipoControle),
    [diarios.data, tipoControle],
  );
  const firstDay = useMemo(() => new Set(groups.slice(0, 1).map((group) => group.key)), [groups]);
  const scope = JSON.stringify([filters.lote, filters.dataOs, tipoControle]);
  const [expanded, setExpanded] = useScopedState(scope, firstDay, "daily.expanded");
  const [selection, setSelection] = useScopedState(scope, NO_SELECTION, "daily.selection");

  const pastas = pastasQuery.data?.pastas;
  const options = dailyTipoOptions(
    Array.isArray(pastas) ? buildOverviewFolders({ pastas, tiposControle }) : [],
    tipoControle,
  ).map((option) => ({ ...option, disabled: diarios.isPending && option.value !== tipoControle }));

  const changeTipo = (next) => {
    share.clearNotice();
    onTipoChange(next);
  };

  let body;
  if (diarios.isError && !diarios.data) {
    body = <QueryError error={diarios.error} onRetry={() => diarios.refetch()} retrying={diarios.isFetching} />;
  } else if (diarios.isPending) {
    body = <DailySkeletonList count={4} />;
  } else if (!groups.length) {
    body = (
      <EmptyState
        icon={<CalendarX className="size-6" />}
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
              onShare={(action) => share.run(buildDailyShare(group, selected, tipoControle), action)}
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
      <SectionHeader title={`${tipoControle} por dia`} loading={diarios.isPending} total={dailyTotal(diarios.data)} />
      <ShareNotice notice={share.notice} />
      {body}
    </>
  );
}
