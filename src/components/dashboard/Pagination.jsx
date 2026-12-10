import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui";

/**
 * Previous/next pager.
 * @param {{ pagina: number, totalPaginas: number, temPaginaAnterior: boolean, temProximaPagina: boolean, disabled?: boolean, onPageChange: (pagina: number) => void }} props
 */
export function Pagination({ pagina, totalPaginas, temPaginaAnterior, temProximaPagina, disabled, onPageChange }) {
  return (
    <nav aria-label="Paginação de relatórios" className="flex items-center justify-center gap-3">
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || !temPaginaAnterior}
        onClick={() => onPageChange(pagina - 1)}
        iconLeft={<ChevronLeft className="size-4" />}
      >
        Anterior
      </Button>
      <span className="text-sm font-semibold tabular-nums text-secondary-label">
        Página {pagina} de {totalPaginas}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled || !temProximaPagina}
        onClick={() => onPageChange(pagina + 1)}
        iconRight={<ChevronRight className="size-4" />}
      >
        Próxima
      </Button>
    </nav>
  );
}
