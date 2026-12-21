import { useCallback, useMemo } from "react";
import { CARREGAMENTO } from "../../domain/relatorio";
import { useRememberedState } from "../../lib/viewMemory";
import { VIEWS } from "./dashboardUtils";

const EMPTY_FILTERS = { lote: "", dataOs: "" };

/**
 * Dashboard view/filter state. Filters are edited in `draft` and only applied
 * on submit (search is trimmed); opening a folder forces the "Por tipo" view.
 * Everything is remembered while navigating inside the app (see `viewMemory`).
 */
export function useDashboardState() {
  const [draft, setDraft] = useRememberedState("dashboard.draft", EMPTY_FILTERS);
  const [filters, setFilters] = useRememberedState("dashboard.filters", EMPTY_FILTERS);
  const [view, setView] = useRememberedState("dashboard.view", VIEWS.folders);
  const [folder, setFolder] = useRememberedState("dashboard.folder", "");
  const [page, setPage] = useRememberedState("dashboard.page", 1);
  const [dailyTipo, setDailyTipo] = useRememberedState("dashboard.tipo", CARREGAMENTO);

  const updateDraft = useCallback((patch) => setDraft((atual) => ({ ...atual, ...patch })), [setDraft]);

  const submitFilters = useCallback(() => {
    setFilters({ lote: draft.lote.trim(), dataOs: draft.dataOs });
    setPage(1);
  }, [draft, setFilters, setPage]);

  const clearFilters = useCallback(() => {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setFolder("");
    setPage(1);
    setView(VIEWS.folders);
  }, [setDraft, setFilters, setFolder, setPage, setView]);

  const switchView = useCallback((next) => {
    setView(next);
    setFolder("");
    setPage(1);
  }, [setFolder, setPage, setView]);

  const openFolder = useCallback((tipoControle) => {
    setView(VIEWS.folders);
    setFolder(tipoControle);
    setPage(1);
  }, [setFolder, setPage, setView]);

  const closeFolder = useCallback(() => {
    setFolder("");
    setPage(1);
  }, [setFolder, setPage]);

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
  }), [draft, filters, view, folder, page, dailyTipo, updateDraft, submitFilters, clearFilters, switchView, openFolder, closeFolder, setPage, setDailyTipo]);
}
