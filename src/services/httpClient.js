import { isAccessExpiringSoon, localAccessExpiresAt, markSessionExpired } from "../context/session";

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

const EMPTY_ACCESS = { token: null, expiresAt: null };
/** Access token (JWT) lives only in this tab's memory; never persisted. */
let access = EMPTY_ACCESS;

function readStored() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "null");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

const writeStored = ({ refreshToken, usuario }) => localStorage.setItem(storageKey, JSON.stringify({ refreshToken, usuario }));

try {
  const legacy = readStored();
  if (legacy && "token" in legacy) writeStored(legacy);
} catch {
  /* private mode */
}

const storedUserId = (raw) => {
  try {
    return JSON.parse(raw || "null")?.usuario?.id ?? null;
  } catch {
    return null;
  }
};

/**
 * Session: localStorage `fumigadoc.auth` keeps only `{ refreshToken, usuario }`;
 * `get()` adds the in-memory `token` (null until restored/refreshed in this tab).
 */
export const authStore = {
  get: () => {
    const stored = readStored();
    return stored ? { ...stored, token: access.token } : null;
  },
  set: (value) => {
    access = value?.token ? { token: value.token, expiresAt: localAccessExpiresAt(value.token) } : EMPTY_ACCESS;
    writeStored(value);
    window.dispatchEvent(new CustomEvent(authChangedEvent, { detail: authStore.get() }));
  },
  clear: () => {
    access = EMPTY_ACCESS;
    localStorage.removeItem(storageKey);
    window.dispatchEvent(new CustomEvent(authChangedEvent, { detail: null }));
  },
  subscribe: (listener) => {
    const onChange = (event) => listener(event.detail);
    const onStorage = (event) => {
      if (event.key !== null && event.key !== storageKey) return;
      if (!event.newValue || storedUserId(event.newValue) !== storedUserId(event.oldValue)) access = EMPTY_ACCESS;
      listener(authStore.get());
    };
    window.addEventListener(authChangedEvent, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(authChangedEvent, onChange);
      window.removeEventListener("storage", onStorage);
    };
  },
};

const SESSION_INVALID_MESSAGE = "Sessão inválida ou expirada.";
const REFRESH_LOCK = "fumigadoc.auth.refresh";

/** 4xx (except 429) from /auth/refresh: the refresh token is no longer accepted. */
const isSessionRejected = (error) => error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 429;

async function postRefresh(retried = false) {
  const refreshToken = readStored()?.refreshToken;
  if (!refreshToken) throw new ApiError(SESSION_INVALID_MESSAGE, { status: 401 });
  let response;
  try {
    response = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, { status: 0 });
  }
  const data = await response.json().catch(() => ({}));
  if (response.ok) {
    authStore.set(data);
    return authStore.get();
  }
  // Refresh tokens rotate: another tab may have used this one while the request was in flight.
  const current = readStored()?.refreshToken;
  if (!retried && current && current !== refreshToken) return postRefresh(true);
  throw new ApiError(data.mensagem || SESSION_INVALID_MESSAGE, { status: response.status, mensagem: data.mensagem || "", data });
}

/** Serializes refreshes across tabs (Web Locks) so two tabs never spend the same rotating refresh token. */
const withRefreshLock = (task) => (globalThis.navigator?.locks?.request ? navigator.locks.request(REFRESH_LOCK, task) : task());

let refreshPromise = null;

/**
 * Exchanges the stored refresh token for a new session. Concurrent callers share
 * one request. Clears the session only when the API rejects the refresh token
 * (network/5xx errors keep it so a later request can retry).
 */
function refreshAuth() {
  if (!refreshPromise) {
    refreshPromise = withRefreshLock(() => postRefresh())
      .catch((error) => {
        if (isSessionRejected(error)) {
          markSessionExpired();
          authStore.clear();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * Makes sure this tab has a usable access token: refreshes when it is missing
 * (page load) or about to expire. Resolves to the session or null (signed out).
 */
export async function ensureFreshAuth() {
  if (!readStored()?.refreshToken) return null;
  if (access.token && !isAccessExpiringSoon(access.token, undefined, access.expiresAt)) return authStore.get();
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
  const token = authenticated ? access.token : null;
  const headers = { ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, { status: 0 });
  }
  if (response.status === 204) return { response, data: null, token };
  const data = await response.json().catch(() => ({}));
  return { response, data, token };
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
  const { response, data, token } = await send(path, options, authenticated);
  if (response.ok) return data;
  if (response.status === 401 && authenticated && retryRefresh) {
    // Another request may already have renewed the token this one was sent with.
    const renewed = access.token && access.token !== token
      ? true
      : await refreshAuth().then(() => true, (error) => {
        if (!isSessionRejected(error)) throw error;
        return false;
      });
    if (renewed) return request(path, options, authenticated, false);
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
