import { isAccessExpiringSoon, markSessionExpired } from "../context/session";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error("VITE_API_URL não foi configurada no build de produção.");
}

const developmentApiUrl = import.meta.env.DEV ? "http://localhost:3000" : "";
export const apiBaseUrl = (configuredApiUrl || developmentApiUrl).replace(/\/$/, "");
const storageKey = "fumigadoc.auth";
const authChangedEvent = "fumigadoc.auth.changed";

export const DEFAULT_ERROR_MESSAGE = "Não foi possível concluir a operação.";
export const NETWORK_ERROR_MESSAGE = "Falha de rede. Verifique a conexão e tente de novo.";

/**
 * Error thrown by `request`. `message` is identical to the legacy `Error` message
 * (joined field errors, else `mensagem`, else a default).
 * - `status`: HTTP status (0 for network failures)
 * - `mensagem`: the API's top-level `mensagem`, if any
 * - `erros`: raw `{ campo: string[] }` field errors (use to map onto form fields)
 * - `data`: full parsed response body
 */
export class ApiError extends Error {
  constructor(message, { status = 0, mensagem = "", erros = null, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.mensagem = mensagem;
    this.erros = erros;
    this.data = data;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

/** Builds the user-facing message exactly like the legacy client. */
export function buildErrorMessage(data) {
  const errors = data?.erros ? Object.values(data.erros).flat().join(" ") : "";
  return errors || data?.mensagem || DEFAULT_ERROR_MESSAGE;
}

/** Persisted session (`{ token, refreshToken, usuario }`) in localStorage `fumigadoc.auth`. */
export const authStore = {
  get: () => { try { return JSON.parse(localStorage.getItem(storageKey) || "null"); } catch { return null; } },
  set: (value) => {
    localStorage.setItem(storageKey, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(authChangedEvent, { detail: value }));
  },
  clear: () => {
    localStorage.removeItem(storageKey);
    window.dispatchEvent(new CustomEvent(authChangedEvent, { detail: null }));
  },
  subscribe: (listener) => {
    const handler = (event) => listener(event.detail ?? authStore.get());
    window.addEventListener(authChangedEvent, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(authChangedEvent, handler);
      window.removeEventListener("storage", handler);
    };
  },
};

let refreshPromise = null;

async function refreshAuth() {
  const auth = authStore.get();
  if (!auth?.refreshToken) throw new Error("Sessão inválida ou expirada.");
  if (!refreshPromise) {
    refreshPromise = fetch(`${apiBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: auth.refreshToken }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.mensagem || "Sessão inválida ou expirada.");
        authStore.set(data);
        return data;
      })
      .catch((error) => {
        markSessionExpired();
        authStore.clear();
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/** Refreshes the access token when it is about to expire. Resolves to the session or null. */
export async function ensureFreshAuth() {
  const auth = authStore.get();
  if (!auth?.token) return null;
  if (!isAccessExpiringSoon(auth.token)) return auth;
  return refreshAuth();
}

async function send(path, options = {}, authenticated = true) {
  if (authenticated) {
    try {
      await ensureFreshAuth();
    } catch {
      /* 401 path below */
    }
  }
  const auth = authStore.get();
  const headers = { ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (authenticated && auth?.token) headers.Authorization = `Bearer ${auth.token}`;
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, { status: 0 });
  }
  if (response.status === 204) return { response, data: null };
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

/**
 * Low-level JSON request against the API.
 * @param {string} path - path starting with `/`
 * @param {RequestInit} [options]
 * @param {boolean} [authenticated=true] - attach the bearer token and refresh on 401 (once)
 * @returns {Promise<any>} parsed JSON body (null for 204)
 * @throws {ApiError}
 */
export async function request(path, options = {}, authenticated = true, retryRefresh = true) {
  const { response, data } = await send(path, options, authenticated);
  if (response.ok) return data;
  if (response.status === 401 && authenticated && retryRefresh) {
    try {
      await refreshAuth();
      return request(path, options, authenticated, false);
    } catch {
      markSessionExpired();
      authStore.clear();
    }
  }
  if (response.status === 401 && authenticated) {
    markSessionExpired();
    authStore.clear();
  }
  const body = data || {};
  throw new ApiError(buildErrorMessage(body), {
    status: response.status,
    mensagem: body.mensagem || "",
    erros: body.erros || null,
    data: body,
  });
}

/** JSON body helper: `jsonBody("POST", payload)` -> RequestInit. */
export const jsonBody = (method, body) => ({ method, body: JSON.stringify(body) });

/** Builds `?a=1&b=2` from an object, skipping empty values. Returns "" when nothing is set. */
export function queryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
