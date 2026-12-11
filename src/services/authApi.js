import { jsonBody, request } from "./httpClient";

/** @param {{ email: string, senha: string }} body */
export const login = (body) => request("/auth/login", jsonBody("POST", body), false);
/**
 * Revokes the refresh token. Aborted after `timeoutMs` (rejects with a network ApiError).
 * @param {string} refreshToken
 * @param {{ timeoutMs?: number }} [options]
 */
export async function logout(refreshToken, { timeoutMs } = {}) {
  const controller = new AbortController();
  const timer = timeoutMs ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await request("/auth/logout", { ...jsonBody("POST", { refreshToken }), signal: controller.signal }, false);
  } finally {
    clearTimeout(timer);
  }
}
/** @param {{ nome: string, email: string, senha: string }} body */
export const cadastro = (body) => request("/auth/cadastro", jsonBody("POST", body), false);
/** @param {{ email: string }} body */
export const esqueciSenha = (body) => request("/auth/esqueci-senha", jsonBody("POST", body), false);
/** @param {{ token: string, senha: string }} body */
export const redefinirSenha = (body) => request("/auth/redefinir-senha", jsonBody("POST", body), false);
