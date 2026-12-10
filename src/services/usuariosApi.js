import { jsonBody, request } from "./httpClient";

/** GET /usuarios -> `{ itens }` */
export const listarUsuarios = () => request("/usuarios");
/**
 * PATCH /usuarios/:id/validar
 * @param {string} id
 * @param {{ ativo?: boolean, role?: string, empresa?: string, empresas?: string[], tiposControle?: string[] }} body
 */
export const validarUsuario = (id, body) => request(`/usuarios/${encodeURIComponent(id)}/validar`, jsonBody("PATCH", body));
/** DELETE /usuarios/:id */
export const excluirUsuario = (id) => request(`/usuarios/${encodeURIComponent(id)}`, { method: "DELETE" });
