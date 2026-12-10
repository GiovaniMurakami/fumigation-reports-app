import { CalendarRange } from "lucide-react";
import { useMemo } from "react";
import { useRefetchOnFocus, useSemanais } from "../../hooks";
import { EmptyState, WeeklySkeletonList } from "../ui";
import { weeklyTotal } from "./dashboardUtils";
import { QueryError } from "./QueryError";
import { SectionHeader } from "./SectionHeader";
import { ShareNotice } from "./ShareNotice";
import { usePackageShare } from "./usePackageShare";
import { toggleInSet, useScopedState } from "./useScopedState";
import { WeeklyGroup } from "./WeeklyGroup";

const NO_TIPOS = new Set();

/**
 * "Por semana" view: weeks (first one open) → control types → O.S. chips,
 * with a share package per week/type. Open groups survive refetches of the same filters.
 * @param {{ filters: { lote: string, dataOs: string } }} props
 */
export function WeeklyView({ filters }) {
  const query = useSemanais(filters);
  const share = usePackageShare();
  useRefetchOnFocus(() => query.refetch({ cancelRefetch: false }));

  const semanas = useMemo(() => (Array.isArray(query.data?.semanas) ? query.data.semanas : []), [query.data]);
  const firstWeek = useMemo(() => new Set(semanas.slice(0, 1).map((semana) => semana.weekKey)), [semanas]);
  const scope = JSON.stringify([filters.lote, filters.dataOs]);
  const [openWeeks, setOpenWeeks] = useScopedState(scope, firstWeek);
  const [openTipos, setOpenTipos] = useScopedState(scope, NO_TIPOS);

  let body;
  if (query.isError && !query.data) {
    body = <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />;
  } else if (query.isPending) {
    body = <WeeklySkeletonList count={3} />;
  } else if (!semanas.length) {
    body = (
      <EmptyState
        icon={<CalendarRange className="size-6" />}
        title="Nenhum relatório encontrado"
        description="Cadastre seu primeiro serviço ou altere a busca."
      />
    );
  } else {
    body = (
      <div className="grid gap-3">
        {semanas.map((semana) => (
          <WeeklyGroup
            key={semana.weekKey}
            semana={semana}
            open={openWeeks.has(semana.weekKey)}
            onOpenChange={() => setOpenWeeks((atual) => toggleInSet(atual, semana.weekKey))}
            openTipos={openTipos}
            onToggleTipo={(tipoKey) => setOpenTipos((atual) => toggleInSet(atual, tipoKey))}
            share={share}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <SectionHeader title="Relatórios semanais" loading={query.isPending} total={weeklyTotal(semanas)} />
      <ShareNotice notice={share.notice} />
      {body}
    </>
  );
}
