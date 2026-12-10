import { useQuery } from "@tanstack/react-query";
import * as cadastrosApi from "../services/cadastrosApi";
import * as empresasApi from "../services/empresasApi";
import * as estoqueApi from "../services/estoqueApi";
import * as usuariosApi from "../services/usuariosApi";
import { queryKeys } from "./queryKeys";

const itens = (data) => (Array.isArray(data?.itens) ? data.itens : []);
const MASTER_DATA_STALE_MS = 5 * 60_000;

/** Companies. `data` = `Empresa[]` ({ id, nome, unidades, areasSetores, ... }). */
export function useEmpresas(options) {
  return useQuery({
    queryKey: queryKeys.empresas.all,
    queryFn: empresasApi.listarEmpresas,
    select: itens,
    staleTime: MASTER_DATA_STALE_MS,
    ...options,
  });
}

/** Clients. `data` = `{ id, nome }[]`. */
export function useClientes(options) {
  return useQuery({
    queryKey: queryKeys.clientes.all,
    queryFn: cadastrosApi.listarClientes,
    select: itens,
    staleTime: MASTER_DATA_STALE_MS,
    ...options,
  });
}

/** Employees (técnicos). `data` = `{ id, nome }[]`. */
export function useFuncionarios(options) {
  return useQuery({
    queryKey: queryKeys.funcionarios.all,
    queryFn: cadastrosApi.listarFuncionarios,
    select: itens,
    staleTime: MASTER_DATA_STALE_MS,
    ...options,
  });
}

/** Global registry. `data` = `{ assinaturas: Assinatura[] }` (never undefined once loaded). */
export function useCadastrosGlobais(options) {
  return useQuery({
    queryKey: queryKeys.cadastrosGlobais.all,
    queryFn: cadastrosApi.obterCadastrosGlobais,
    select: (data) => data?.cadastro || { assinaturas: [] },
    staleTime: MASTER_DATA_STALE_MS,
    ...options,
  });
}

/** Users (admin only — pass `{ enabled: isAdmin }`). `data` = `Usuario[]`. */
export function useUsuarios(options) {
  return useQuery({
    queryKey: queryKeys.usuarios.all,
    queryFn: usuariosApi.listarUsuarios,
    select: itens,
    ...options,
  });
}

/**
 * Available stock lots. `data` = `{ lote, quantidade, unidade, ... }[]`.
 * @param {{ lote?: string }} [filtros]
 * @param {object} [options]
 */
export function useEstoqueDisponivel(filtros = {}, options) {
  const params = filtros.lote ? { lote: filtros.lote } : {};
  return useQuery({
    queryKey: queryKeys.estoque.disponivel(params),
    queryFn: () => estoqueApi.listarEstoqueDisponivel(params),
    select: itens,
    ...options,
  });
}
