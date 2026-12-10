import { useCallback, useMemo, useState } from "react";
import { CARREGAMENTO } from "../../domain/relatorio";
import { VIEWS } from "./dashboardUtils";

const EMPTY_FILTERS = { lote: "", dataOs: "" };

/**
 * Dashboard view/filter state. Filters are edited in `draft` and only applied
 * on submit (search is trimmed); opening a folder forces the "Por tipo" view.
 */
export function useDashboardState() {
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [view, setView] = useState(VIEWS.folders);
  const [folder, setFolder] = useState("");
  const [page, setPage] = useState(1);
  const [dailyTipo, setDailyTipo] = useState(CARREGAMENTO);

  const updateDraft = useCallback((patch) => setDraft((atual) => ({ ...atual, ...patch })), []);

  const submitFilters = useCallback(() => {
    setFilters({ lote: draft.lote.trim(), dataOs: draft.dataOs });
    setPage(1);
  }, [draft]);

  const clearFilters = useCallback(() => {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setFolder("");
    setPage(1);
    setView(VIEWS.folders);
  }, []);

  const switchView = useCallback((next) => {
    setView(next);
    setFolder("");
    setPage(1);
  }, []);

  const openFolder = useCallback((tipoControle) => {
    setView(VIEWS.folders);
    setFolder(tipoControle);
    setPage(1);
  }, []);

  const closeFolder = useCallback(() => {
    setFolder("");
    setPage(1);
  }, []);

  return useMemo(() => ({
    draft,
    filters,
    view,
    folder,
    page,
    dailyTipo,
    hasActiveFilters: Boolean(filters.lote || filters.dataOs || folder),
    updateDraft,
    submitFilters,
    clearFilters,
    switchView,
    openFolder,
    closeFolder,
    setPage,
    selectDailyTipo: setDailyTipo,
  }), [draft, filters, view, folder, page, dailyTipo, updateDraft, submitFilters, clearFilters, switchView, openFolder, closeFolder]);
}
