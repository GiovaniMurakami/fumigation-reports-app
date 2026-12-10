import { jsonBody, request } from "./httpClient";

/** GET /cadastros-globais -> `{ cadastro: { assinaturas } }` */
export const obterCadastrosGlobais = () => request("/cadastros-globais");
/** PUT /cadastros-globais with `{ assinaturas }` */
export const salvarCadastrosGlobais = (body) => request("/cadastros-globais", jsonBody("PUT", body));
/** GET /funcionarios -> `{ itens }` */
export const listarFuncionarios = () => request("/funcionarios");
/** PUT /funcionarios with `{ funcionarios }` */
export const salvarFuncionarios = (body) => request("/funcionarios", jsonBody("PUT", body));
/** GET /clientes -> `{ itens }` */
export const listarClientes = () => request("/clientes");
/** PUT /clientes with `{ clientes }` */
export const salvarClientes = (body) => request("/clientes", jsonBody("PUT", body));
