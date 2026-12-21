import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import * as pacotesApi from "../services/pacotesApi";
import * as relatoriosApi from "../services/relatoriosApi";
import { queryKeys } from "./queryKeys";

/** Drops empty filter values so equivalent filters share a cache entry. */
function compact(filtros = {}) {
  return Object.fromEntries(
    Object.entries(filtros).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  );
}

/**
 * Folder aggregate. `data` = raw `{ pastas }`.
 * @param {{ lote?: string, dataOs?: string }} [filtros]
 * @param {object} [options] - extra useQuery options
 */
export function usePastas(filtros, options) {
  const params = compact(filtros);
  return useQuery({
    queryKey: queryKeys.relatorios.pastas(params),
    queryFn: () => relatoriosApi.listarPastas(params),
    ...options,
  });
}

/**
 * Paginated report list. `data` = raw `{ itens, paginacao }`; keeps the previous
 * page while the next one loads (`isPlaceholderData`).
 * @param {{ lote?: string, dataOs?: string, tipoControle?: string, ordenar?: string, pagina?: number, limite?: number }} [filtros]
 * @param {object} [options]
 */
export function useRelatorios(filtros, options) {
  const params = compact({ pagina: 1, limite: 20, ...filtros });
  return useQuery({
    queryKey: queryKeys.relatorios.list(params),
    queryFn: () => relatoriosApi.listar(params),
    placeholderData: keepPreviousData,
    ...options,
  });
}

/**
 * Latest created reports (dashboard overview). `data` = `itens` array.
 * @param {{ lote?: string, dataOs?: string, limite?: number }} [filtros] - limite defaults to 9
 * @param {object} [options]
 */
export function useUltimosRelatorios(filtros, options) {
  const params = compact({ limite: 9, ...filtros });
  return useQuery({
    queryKey: queryKeys.relatorios.ultimos(params),
    queryFn: () => relatoriosApi.listar({ ...params, ordenar: "criados", pagina: 1 }),
    select: (data) => data?.itens || [],
    ...options,
  });
}

/**
 * Weekly groups. `data` = raw `{ semanas }`.
 * @param {{ lote?: string, dataOs?: string }} [filtros]
 * @param {object} [options]
 */
export function useSemanais(filtros, options) {
  const params = compact(filtros);
  return useQuery({
    queryKey: queryKeys.relatorios.semanais(params),
    queryFn: () => relatoriosApi.listarSemanais(params),
    ...options,
  });
}

/**
 * Daily groups for one control type. `data` = raw `{ dias, total }`.
 * @param {{ lote?: string, dataOs?: string, tipoControle?: string }} [filtros] - tipoControle defaults to "Carregamento"
 * @param {object} [options]
 */
export function useDiarios(filtros, options) {
  const params = compact({ tipoControle: "Carregamento", ...filtros });
  return useQuery({
    queryKey: queryKeys.relatorios.diarios(params),
    queryFn: () => relatoriosApi.listarDiarios(params),
    ...options,
  });
}

/**
 * `useDiarios` for several control types at once (one query per type, shared cache).
 * `results[i]` belongs to `tipos[i]`; the flags aggregate every query.
 * @param {object} filtros
 * @param {string[]} tipos
 */
export function useDiariosDeTipos(filtros, tipos) {
  return useQueries({
    queries: tipos.map((tipoControle) => {
      const params = compact({ ...filtros, tipoControle });
      return {
        queryKey: queryKeys.relatorios.diarios(params),
        queryFn: () => relatoriosApi.listarDiarios(params),
      };
    }),
    combine: (results) => ({
      results,
      isPending: results.some((result) => result.isPending),
      isError: results.some((result) => result.isError),
      error: results.find((result) => result.error)?.error ?? null,
      isFetching: results.some((result) => result.isFetching),
      hasAllData: results.every((result) => result.data),
      refetch: (options) => Promise.all(results.map((result) => result.refetch(options))),
    }),
  });
}

/**
 * Single report by id (disabled while `id` is empty).
 * @param {string} id
 * @param {object} [options]
 */
export function useRelatorio(id, options) {
  return useQuery({
    queryKey: queryKeys.relatorios.detail(id),
    queryFn: () => relatoriosApi.buscar(id),
    enabled: Boolean(id),
    ...options,
  });
}

/**
 * Publicly shared report (no auth). No retries: invalid tokens fail fast.
 * @param {string} token
 * @param {object} [options]
 */
export function useRelatorioPublico(token, options) {
  return useQuery({
    queryKey: queryKeys.publico.relatorio(token),
    queryFn: () => relatoriosApi.publico(token),
    enabled: Boolean(token),
    retry: false,
    ...options,
  });
}

/**
 * Publicly shared weekly package (no auth).
 * @param {string} token
 * @param {object} [options]
 */
export function usePacotePublico(token, options) {
  return useQuery({
    queryKey: queryKeys.publico.pacote(token),
    queryFn: () => pacotesApi.publicoPacote(token),
    enabled: Boolean(token),
    retry: false,
    ...options,
  });
}
