import { FolderOpen } from "lucide-react";
import { usePastas, useRefetchOnFocus, useRelatorios, useUltimosRelatorios } from "../../hooks";
import { EmptyState, FolderSkeletonGrid } from "../ui";
import { buildOverviewFolders, LATEST_LIMIT, OVERVIEW_LIMIT, overviewTotal } from "./dashboardUtils";
import { FolderCard } from "./FolderCard";
import { LatestReports } from "./LatestReports";
import { QueryError } from "./QueryError";
import { SectionHeader } from "./SectionHeader";

const rawResponse = (data) => data;

/**
 * "Por tipo" overview: folder grid + latest reports. When `/relatorios/pastas`
 * fails or returns no array, folders are built from a 40-report sample.
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.filters
 * @param {string[]} [props.tiposControle] - user's allowed types (empty = all)
 * @param {(tipoControle: string) => void} props.onOpenFolder
 */
export function FolderOverview({ filters, tiposControle, onOpenFolder }) {
  const pastasQuery = usePastas(filters);
  const latestQuery = useUltimosRelatorios({ ...filters, limite: LATEST_LIMIT }, { select: rawResponse });
  const needsFallback = pastasQuery.isError || (pastasQuery.isSuccess && !Array.isArray(pastasQuery.data?.pastas));
  const fallbackQuery = useRelatorios({ ...filters, pagina: 1, limite: OVERVIEW_LIMIT }, { enabled: needsFallback });

  useRefetchOnFocus(() => Promise.all([
    pastasQuery.refetch({ cancelRefetch: false }),
    latestQuery.refetch({ cancelRefetch: false }),
    needsFallback ? fallbackQuery.refetch({ cancelRefetch: false }) : null,
  ]));

  const pastas = Array.isArray(pastasQuery.data?.pastas) ? pastasQuery.data.pastas : null;
  const latest = latestQuery.data?.itens || [];
  const loading = pastasQuery.isPending || latestQuery.isPending || (needsFallback && fallbackQuery.isPending);
  const failed = latestQuery.isError || (needsFallback && fallbackQuery.isError);

  const retry = () => {
    if (latestQuery.isError) void latestQuery.refetch();
    if (pastasQuery.isError) void pastasQuery.refetch();
    if (fallbackQuery.isError) void fallbackQuery.refetch();
  };

  const header = (total) => <SectionHeader title="Pastas de relatórios" loading={loading} total={total} />;

  if (failed) {
    return (
      <>
        {header(0)}
        <QueryError
          error={latestQuery.error || fallbackQuery.error}
          onRetry={retry}
          retrying={latestQuery.isFetching || fallbackQuery.isFetching}
        />
      </>
    );
  }

  if (loading) {
    return (
      <>
        {header()}
        <FolderSkeletonGrid count={6} />
        <LatestReports items={[]} loading />
      </>
    );
  }

  const folders = buildOverviewFolders({
    pastas,
    latest,
    fallbackItems: fallbackQuery.data?.itens,
    tiposControle,
  });
  const total = overviewTotal({ pastas, latestResponse: latestQuery.data, fallbackResponse: fallbackQuery.data });

  if (!folders.length && !total && !latest.length) {
    return (
      <>
        {header(total)}
        <EmptyState
          icon={<FolderOpen className="size-6" />}
          title="Nenhum relatório encontrado"
          description="Cadastre seu primeiro serviço ou altere a busca."
        />
      </>
    );
  }

  return (
    <>
      {header(total)}
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {folders.map((folder) => (
          <FolderCard key={folder.tipoControle} folder={folder} onOpen={onOpenFolder} />
        ))}
      </div>
      <LatestReports items={latest} />
    </>
  );
}
