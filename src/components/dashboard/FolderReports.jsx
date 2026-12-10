import { FileSearch } from "lucide-react";
import { useRefetchOnFocus, useRelatorios } from "../../hooks";
import { cn } from "../../lib/cn";
import { EmptyState, ReportSkeletonGrid } from "../ui";
import { PAGE_SIZE, paginacaoOf, sortRecent } from "./dashboardUtils";
import { Pagination } from "./Pagination";
import { QueryError } from "./QueryError";
import { ReportGrid } from "./ReportCard";
import { SectionHeader } from "./SectionHeader";

/** Keeps the previous page only while paging inside the same folder. */
const samePastaPlaceholder = (tipoControle) => (previous, previousQuery) =>
  previousQuery?.queryKey?.[2]?.tipoControle === tipoControle ? previous : undefined;

/**
 * Reports of one control type, paginated (20 per page).
 * @param {object} props
 * @param {{ lote: string, dataOs: string }} props.filters
 * @param {string} props.tipoControle
 * @param {number} props.page
 * @param {(page: number) => void} props.onPageChange
 * @param {() => void} props.onBack
 */
export function FolderReports({ filters, tipoControle, page, onPageChange, onBack }) {
  const query = useRelatorios(
    { ...filters, tipoControle, pagina: page, limite: PAGE_SIZE },
    { placeholderData: samePastaPlaceholder(tipoControle) },
  );
  useRefetchOnFocus(() => query.refetch({ cancelRefetch: false }));

  const items = sortRecent(query.data?.itens || []);
  const paginacao = paginacaoOf(query.data, page, PAGE_SIZE);
  const header = (
    <SectionHeader title={tipoControle} loading={query.isPending} total={paginacao.total} onBack={onBack} />
  );

  if (query.isError && !query.data) {
    return (
      <>
        {header}
        <QueryError error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} />
      </>
    );
  }

  return (
    <div className="grid animate-fade-in gap-5 motion-reduce:animate-none">
      {header}
      {query.isPending ? (
        <ReportSkeletonGrid count={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileSearch className="size-6" />}
          title="Nenhum relatório encontrado"
          description="Cadastre seu primeiro serviço ou altere a busca."
        />
      ) : (
        <>
          <ReportGrid
            items={items}
            className={cn("transition-opacity duration-200", query.isPlaceholderData && "opacity-60")}
          />
          {paginacao.totalPaginas > 1 ? (
            <Pagination
              {...paginacao}
              disabled={query.isFetching}
              onPageChange={onPageChange}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
