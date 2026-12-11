import { jsonBody, queryString, request } from "./httpClient";

/**
 * GET /relatorios -> `{ itens, paginacao }`
 * @param {{ lote?: string, dataOs?: string, tipoControle?: string, ordenar?: string, pagina?: number, limite?: number }} [filtros]
 */
export const listar = ({ lote = "", dataOs = "", tipoControle = "", ordenar = "", pagina = 1, limite = 20 } = {}) =>
  request(`/relatorios${queryString({ pagina: String(pagina), limite: String(limite), lote, dataOs, tipoControle, ordenar })}`);

/** GET /relatorios/pastas -> `{ pastas }` */
export const listarPastas = ({ lote = "", dataOs = "" } = {}) =>
  request(`/relatorios/pastas${queryString({ lote, dataOs })}`);

/** GET /relatorios/semanais -> `{ semanas }` */
export const listarSemanais = ({ lote = "", dataOs = "" } = {}) =>
  request(`/relatorios/semanais${queryString({ lote, dataOs })}`);

/** GET /relatorios/diarios -> `{ dias, total }`. `tipoControle` defaults to "Carregamento". */
export const listarDiarios = ({ lote = "", dataOs = "", tipoControle = "Carregamento" } = {}) =>
  request(`/relatorios/diarios${queryString({ lote, dataOs, tipoControle })}`);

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
