import { jsonBody, queryString, request } from "./httpClient";

/**
 * GET /relatorios -> `{ itens, paginacao }`
 * @param {{ lote?: string, dataOs?: string, dataInicio?: string, dataFim?: string, tipoControle?: string, ordenar?: string, pagina?: number, limite?: number }} [filtros]
 */
export const listar = ({
  lote = "", dataOs = "", dataInicio = "", dataFim = "", tipoControle = "", ordenar = "", pagina = 1, limite = 20,
} = {}) =>
  request(`/relatorios${queryString({
    pagina: String(pagina), limite: String(limite), lote, dataOs, dataInicio, dataFim, tipoControle, ordenar,
  })}`);

/** GET /relatorios/pastas -> `{ pastas }` */
export const listarPastas = ({ lote = "", dataOs = "", dataInicio = "", dataFim = "" } = {}) =>
  request(`/relatorios/pastas${queryString({ lote, dataOs, dataInicio, dataFim })}`);

/** GET /relatorios/semanais -> `{ semanas }` */
export const listarSemanais = ({ lote = "", dataOs = "", dataInicio = "", dataFim = "" } = {}) =>
  request(`/relatorios/semanais${queryString({ lote, dataOs, dataInicio, dataFim })}`);

/** GET /relatorios/diarios -> `{ dias, total }`. `tipoControle` defaults to "Carregamento". */
export const listarDiarios = ({
  lote = "", dataOs = "", dataInicio = "", dataFim = "", tipoControle = "Carregamento",
} = {}) =>
  request(`/relatorios/diarios${queryString({ lote, dataOs, dataInicio, dataFim, tipoControle })}`);

/** GET /relatorios/:id */
export const buscar = (id) => request(`/relatorios/${encodeURIComponent(id)}`);
/** POST /relatorios */
export const criar = (body) => request("/relatorios", jsonBody("POST", body));
/** PATCH /relatorios/:id (always send `fotos`: the API resets them to [] when omitted). */
export const atualizar = (id, body) => request(`/relatorios/${encodeURIComponent(id)}`, jsonBody("PATCH", body));
/** DELETE /relatorios/:id (soft delete, purged after 7 days) */
export const excluir = (id) => request(`/relatorios/${encodeURIComponent(id)}`, { method: "DELETE" });
/** POST /relatorios/:id/compartilhar -> `{ token, url, ... }` */
export const compartilhar = (id) => request(`/relatorios/${encodeURIComponent(id)}/compartilhar`, { method: "POST" });
/** DELETE /relatorios/:id/compartilhar */
export const revogarCompartilhamento = (id) =>
  request(`/relatorios/${encodeURIComponent(id)}/compartilhar`, { method: "DELETE" });
/** GET /publico/relatorios/:token (unauthenticated) */
export const publico = (token) => request(`/publico/relatorios/${encodeURIComponent(token)}`, {}, false);
