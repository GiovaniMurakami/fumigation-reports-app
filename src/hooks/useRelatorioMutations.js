import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as pacotesApi from "../services/pacotesApi";
import * as relatoriosApi from "../services/relatoriosApi";
import { queryKeys } from "./queryKeys";

/** Invalidates every report list/aggregate (not the cached details). */
function invalidateListas(queryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.relatorios.lists() }),
    queryClient.invalidateQueries({ queryKey: ["relatorios", "ultimos"] }),
    queryClient.invalidateQueries({ queryKey: ["relatorios", "pastas"] }),
    queryClient.invalidateQueries({ queryKey: ["relatorios", "semanais"] }),
    queryClient.invalidateQueries({ queryKey: ["relatorios", "diarios"] }),
  ]);
}

/**
 * POST /relatorios. `mutate(body)`; resolves to the created report (seeded into the detail cache).
 * Invalidates report lists and stock (Carregamento consumes stock).
 */
export function useCriarRelatorio(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => relatoriosApi.criar(body),
    ...options,
    onSuccess: async (item, ...rest) => {
      if (item?.id) queryClient.setQueryData(queryKeys.relatorios.detail(item.id), item);
      await Promise.all([
        invalidateListas(queryClient),
        queryClient.invalidateQueries({ queryKey: queryKeys.estoque.all }),
      ]);
      return options?.onSuccess?.(item, ...rest);
    },
  });
}

/**
 * PATCH /relatorios/:id. `mutate({ id, body })` (build body with `toPatchPayload`).
 * Writes the response into the detail cache and invalidates lists and stock.
 */
export function useAtualizarRelatorio(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) => relatoriosApi.atualizar(id, body),
    ...options,
    onSuccess: async (item, variables, ...rest) => {
      queryClient.setQueryData(queryKeys.relatorios.detail(variables.id), item);
      await Promise.all([
        invalidateListas(queryClient),
        queryClient.invalidateQueries({ queryKey: queryKeys.estoque.all }),
      ]);
      return options?.onSuccess?.(item, variables, ...rest);
    },
  });
}

/** DELETE /relatorios/:id. `mutate(id)`. Removes the detail cache and invalidates lists. */
export function useExcluirRelatorio(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => relatoriosApi.excluir(id),
    ...options,
    onSuccess: async (data, id, ...rest) => {
      queryClient.removeQueries({ queryKey: queryKeys.relatorios.detail(id) });
      await Promise.all([
        invalidateListas(queryClient),
        queryClient.invalidateQueries({ queryKey: queryKeys.estoque.all }),
      ]);
      return options?.onSuccess?.(data, id, ...rest);
    },
  });
}

/**
 * POST /relatorios/:id/compartilhar. `mutate(id)` resolves to `{ url, ... }`;
 * the cached detail gets `compartilhamentoAtivo: true, linkCompartilhamento: url`.
 */
export function useCompartilharRelatorio(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => relatoriosApi.compartilhar(id),
    ...options,
    onSuccess: (data, id, ...rest) => {
      queryClient.setQueryData(queryKeys.relatorios.detail(id), (atual) => (
        atual ? { ...atual, compartilhamentoAtivo: true, linkCompartilhamento: data?.url } : atual
      ));
      return options?.onSuccess?.(data, id, ...rest);
    },
  });
}

/** DELETE /relatorios/:id/compartilhar. `mutate(id)`; clears the share link in the detail cache. */
export function useRevogarCompartilhamento(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => relatoriosApi.revogarCompartilhamento(id),
    ...options,
    onSuccess: (data, id, ...rest) => {
      queryClient.setQueryData(queryKeys.relatorios.detail(id), (atual) => (
        atual ? { ...atual, compartilhamentoAtivo: false, linkCompartilhamento: "" } : atual
      ));
      return options?.onSuccess?.(data, id, ...rest);
    },
  });
}

/**
 * Shares a weekly package. `mutate({ weekKey, inicio, fim, tipoControle, cliente, relatorioIds })`.
 * Invalidates weekly/daily aggregates (they carry package state).
 */
export function useCompartilharPacote(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params) => pacotesApi.compartilharPacoteSemanal(params),
    ...options,
    onSuccess: async (...args) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["relatorios", "semanais"] }),
        queryClient.invalidateQueries({ queryKey: ["relatorios", "diarios"] }),
      ]);
      return options?.onSuccess?.(...args);
    },
  });
}

/** Revokes a weekly package. `mutate({ weekKey, tipoControle, cliente })`. */
export function useRevogarPacote(options) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params) => pacotesApi.revogarPacoteSemanal(params),
    ...options,
    onSuccess: async (...args) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["relatorios", "semanais"] }),
        queryClient.invalidateQueries({ queryKey: ["relatorios", "diarios"] }),
      ]);
      return options?.onSuccess?.(...args);
    },
  });
}
