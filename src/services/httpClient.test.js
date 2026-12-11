import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_REASON_KEY } from "../context/session";
import { apiBaseUrl, authStore, ensureFreshAuth, request } from "./httpClient";

const STORAGE_KEY = "fumigadoc.auth";
const usuario = { id: "u1", nome: "Ana", role: "admin" };

function jwt(lifetimeSeconds = 900, iat = Math.floor(Date.now() / 1000)) {
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${encode({ alg: "HS384" })}.${encode({ id: "u1", iat, exp: iat + lifetimeSeconds })}.sig`;
}

const json = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY));
const calls = (fetchMock, path) => fetchMock.mock.calls.filter(([url]) => url === `${apiBaseUrl}${path}`);
const bearer = (call) => call[1].headers.Authorization;

let fetchMock;

beforeEach(() => {
  authStore.clear();
  sessionStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("authStore", () => {
  it("persists only refreshToken and usuario; the access token stays in memory", () => {
    const token = jwt();
    authStore.set({ token, refreshToken: "r1", usuario });
    expect(stored()).toEqual({ refreshToken: "r1", usuario });
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain(token);
    expect(authStore.get()).toEqual({ refreshToken: "r1", usuario, token });
  });

  it("drops a legacy access token found in localStorage on load", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: "old", refreshToken: "r1", usuario }));
    vi.resetModules();
    const fresh = await import("./httpClient");
    expect(stored()).toEqual({ refreshToken: "r1", usuario });
    expect(fresh.authStore.get().token).toBeNull();
  });
});

describe("session refresh", () => {
  it("obtains an access token from the refresh token on load, sharing one request between callers", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ refreshToken: "r1", usuario }));
    const token = jwt();
    fetchMock.mockImplementation(async (url) => (url.endsWith("/auth/refresh")
      ? json(200, { token, refreshToken: "r2", usuario })
      : json(200, { ok: true })));

    const [a, b] = await Promise.all([ensureFreshAuth(), request("/relatorios/1")]);
    expect(a.token).toBe(token);
    expect(calls(fetchMock, "/auth/refresh")).toHaveLength(1);
    expect(JSON.parse(calls(fetchMock, "/auth/refresh")[0][1].body)).toEqual({ refreshToken: "r1" });
    expect(b).toEqual({ ok: true });
    expect(bearer(calls(fetchMock, "/relatorios/1")[0])).toBe(`Bearer ${token}`);
    expect(stored()).toEqual({ refreshToken: "r2", usuario });
  });

  it("refreshes before the request when the access token is about to expire", async () => {
    authStore.set({ token: jwt(60), refreshToken: "r1", usuario });
    const token = jwt();
    fetchMock.mockImplementation(async (url) => (url.endsWith("/auth/refresh")
      ? json(200, { token, refreshToken: "r2", usuario })
      : json(200, {})));

    await request("/relatorios");
    expect(calls(fetchMock, "/auth/refresh")).toHaveLength(1);
    expect(bearer(calls(fetchMock, "/relatorios")[0])).toBe(`Bearer ${token}`);
  });

  it("uses the token lifetime on the local clock (device clock ahead of the server)", async () => {
    const serverNow = Math.floor(Date.now() / 1000) - 60 * 60;
    authStore.set({ token: jwt(900, serverNow), refreshToken: "r1", usuario });
    fetchMock.mockResolvedValue(json(200, {}));
    await request("/relatorios");
    expect(calls(fetchMock, "/auth/refresh")).toHaveLength(0);
  });

  it("refreshes once on concurrent 401s and retries each request with the new token", async () => {
    const oldToken = jwt();
    const newToken = jwt(900, Math.floor(Date.now() / 1000) + 1);
    authStore.set({ token: oldToken, refreshToken: "r1", usuario });
    fetchMock.mockImplementation(async (url, init) => {
      if (url.endsWith("/auth/refresh")) return json(200, { token: newToken, refreshToken: "r2", usuario });
      return init.headers.Authorization === `Bearer ${newToken}` ? json(200, { url }) : json(401, { mensagem: "Token expirado." });
    });

    const results = await Promise.all([request("/a"), request("/b"), request("/c")]);
    expect(results.map((item) => item.url)).toEqual([`${apiBaseUrl}/a`, `${apiBaseUrl}/b`, `${apiBaseUrl}/c`]);
    expect(calls(fetchMock, "/auth/refresh")).toHaveLength(1);
  });

  it("does not refresh again when another request already renewed the token", async () => {
    const oldToken = jwt();
    const newToken = jwt(900, Math.floor(Date.now() / 1000) + 1);
    authStore.set({ token: oldToken, refreshToken: "r1", usuario });
    fetchMock.mockImplementation(async (url, init) => {
      if (init.headers.Authorization === `Bearer ${oldToken}`) {
        authStore.set({ token: newToken, refreshToken: "r2", usuario });
        return json(401, {});
      }
      return json(200, { ok: true });
    });

    await expect(request("/a")).resolves.toEqual({ ok: true });
    expect(calls(fetchMock, "/auth/refresh")).toHaveLength(0);
  });

  it("clears the session and flags it as expired when the refresh token is rejected", async () => {
    authStore.set({ token: jwt(), refreshToken: "r1", usuario });
    fetchMock.mockImplementation(async (url) => (url.endsWith("/auth/refresh")
      ? json(401, { mensagem: "Sessão inválida ou expirada." })
      : json(401, {})));

    await expect(request("/a")).rejects.toMatchObject({ status: 401 });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(authStore.get()).toBeNull();
    expect(sessionStorage.getItem(SESSION_REASON_KEY)).toBe("expired");
  });

  it("keeps the session when the refresh fails because of the network", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ refreshToken: "r1", usuario }));
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(ensureFreshAuth()).rejects.toMatchObject({ status: 0 });
    expect(stored()).toEqual({ refreshToken: "r1", usuario });
    expect(sessionStorage.getItem(SESSION_REASON_KEY)).toBeNull();
  });

  it("retries with the rotated refresh token when another tab refreshed first", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ refreshToken: "r1", usuario }));
    const token = jwt();
    fetchMock.mockImplementation(async (url, init) => {
      if (JSON.parse(init.body).refreshToken === "r1") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ refreshToken: "r2", usuario }));
        return json(401, {});
      }
      return json(200, { token, refreshToken: "r3", usuario });
    });

    await expect(ensureFreshAuth()).resolves.toMatchObject({ token, refreshToken: "r3" });
    expect(calls(fetchMock, "/auth/refresh")).toHaveLength(2);
  });
});
