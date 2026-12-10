import { jsonBody, request } from "./httpClient";

/** GET /empresas -> `{ itens: Empresa[] }` */
export const listarEmpresas = () => request("/empresas");
/** POST /empresas */
export const criarEmpresa = (body) => request("/empresas", jsonBody("POST", body));
/** PUT /empresas/:id */
export const atualizarEmpresa = (id, body) => request(`/empresas/${encodeURIComponent(id)}`, jsonBody("PUT", body));
