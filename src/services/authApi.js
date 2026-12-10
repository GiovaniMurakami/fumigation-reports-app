import { jsonBody, request } from "./httpClient";

/** @param {{ email: string, senha: string }} body */
export const login = (body) => request("/auth/login", jsonBody("POST", body), false);
/** @param {string} refreshToken */
export const logout = (refreshToken) => request("/auth/logout", jsonBody("POST", { refreshToken }), false);
/** @param {{ nome: string, email: string, senha: string }} body */
export const cadastro = (body) => request("/auth/cadastro", jsonBody("POST", body), false);
/** @param {{ email: string }} body */
export const esqueciSenha = (body) => request("/auth/esqueci-senha", jsonBody("POST", body), false);
/** @param {{ token: string, senha: string }} body */
export const redefinirSenha = (body) => request("/auth/redefinir-senha", jsonBody("POST", body), false);
