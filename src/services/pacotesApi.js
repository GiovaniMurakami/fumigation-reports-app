import { jsonBody, request } from "./httpClient";

/**
 * POST /relatorios/semanais/compartilhar — shares a weekly package.
 * `tiposControle` (several types in one package) is sent only when informed.
 * @param {{ weekKey: string, inicio?: string, fim?: string, tipoControle?: string, tiposControle?: string[], cliente?: string, relatorioIds: string[] }} params
 */
export const compartilharPacoteSemanal = ({ weekKey, inicio = "", fim = "", tipoControle = "", tiposControle, cliente = "", relatorioIds }) =>
  request("/relatorios/semanais/compartilhar", jsonBody("POST", {
    weekKey,
    inicio,
    fim,
    tipoControle,
    ...(tiposControle?.length ? { tiposControle } : {}),
    cliente,
    relatorioIds,
  }));

/**
 * DELETE /relatorios/semanais/compartilhar — revokes a weekly package.
 * @param {{ weekKey: string, tipoControle?: string, cliente?: string }} params
 */
export const revogarPacoteSemanal = ({ weekKey, tipoControle = "", cliente = "" }) =>
  request("/relatorios/semanais/compartilhar", jsonBody("DELETE", { weekKey, tipoControle, cliente }));

/** GET /publico/pacotes/:token (unauthenticated) */
export const publicoPacote = (token) => request(`/publico/pacotes/${encodeURIComponent(token)}`, {}, false);
