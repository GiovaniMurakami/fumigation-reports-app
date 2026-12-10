import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as cadastrosApi from "../services/cadastrosApi";
import * as empresasApi from "../services/empresasApi";
import * as usuariosApi from "../services/usuariosApi";
import { queryKeys } from "./queryKeys";

function invalidatingMutation(mutationFn, keys, options) {
  return (queryClient) => ({
    mutationFn,
    ...options,
    onSuccess: async (...args) => {
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      return options?.onSuccess?.(...args);
    },
  });
}

/**
 * Creates or updates a company. `mutate({ id?, ...body })`: PUT when `id` is set, else POST.
 * Invalidates `empresas`.
 */
export function useSalvarEmpresa(options) {
  const queryClient = useQueryClient();
  return useMutation(invalidatingMutation(
    ({ id, ...body }) => (id ? empresasApi.atualizarEmpresa(id, body) : empresasApi.criarEmpresa(body)),
    [queryKeys.empresas.all],
    options,
  )(queryClient));
}

/** PUT /clientes. `mutate({ clientes })`. Invalidates `clientes`. */
export function useSalvarClientes(options) {
  const queryClient = useQueryClient();
  return useMutation(invalidatingMutation(cadastrosApi.salvarClientes, [queryKeys.clientes.all], options)(queryClient));
}

/** PUT /funcionarios. `mutate({ funcionarios })`. Invalidates `funcionarios`. */
export function useSalvarFuncionarios(options) {
  const queryClient = useQueryClient();
  return useMutation(invalidatingMutation(cadastrosApi.salvarFuncionarios, [queryKeys.funcionarios.all], options)(queryClient));
}

/** PUT /cadastros-globais. `mutate({ assinaturas })`. Invalidates `cadastros-globais`. */
export function useSalvarCadastrosGlobais(options) {
  const queryClient = useQueryClient();
  return useMutation(invalidatingMutation(cadastrosApi.salvarCadastrosGlobais, [queryKeys.cadastrosGlobais.all], options)(queryClient));
}

/** PATCH /usuarios/:id/validar. `mutate({ id, body })`. Invalidates `usuarios`. */
export function useValidarUsuario(options) {
  const queryClient = useQueryClient();
  return useMutation(invalidatingMutation(
    ({ id, body }) => usuariosApi.validarUsuario(id, body),
    [queryKeys.usuarios.all],
    options,
  )(queryClient));
}

/** DELETE /usuarios/:id. `mutate(id)`. Invalidates `usuarios`. */
export function useExcluirUsuario(options) {
  const queryClient = useQueryClient();
  return useMutation(invalidatingMutation(usuariosApi.excluirUsuario, [queryKeys.usuarios.all], options)(queryClient));
}
