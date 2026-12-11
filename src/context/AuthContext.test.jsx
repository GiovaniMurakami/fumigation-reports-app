import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Guard } from "../components/Guard";
import { queryClient } from "../lib/queryClient";
import { apiBaseUrl, authStore } from "../services/httpClient";
import { AuthProvider, useAuth } from "./AuthContext";

const usuario = { id: "u1", nome: "Ana", role: "admin" };
const json = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function jwt() {
  const iat = Math.floor(Date.now() / 1000);
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=+$/, "");
  return `${encode({ alg: "HS384" })}.${encode({ id: "u1", iat, exp: iat + 900 })}.sig`;
}

function LogoutButton() {
  const { logout } = useAuth();
  return <button type="button" onClick={() => logout()}>Sair</button>;
}

function renderApp() {
  const router = createMemoryRouter(
    [
      { path: "/", element: <Guard><p>Painel</p><LogoutButton /></Guard> },
      { path: "/login", element: <p>Tela de login</p> },
    ],
    { initialEntries: ["/"] },
  );
  return render(<AuthProvider><RouterProvider router={router} /></AuthProvider>);
}

let fetchMock;

beforeEach(() => {
  authStore.clear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("AuthProvider session restore", () => {
  it("shows a spinner (not the login page) while restoring, then the guarded page", async () => {
    localStorage.setItem("fumigadoc.auth", JSON.stringify({ refreshToken: "r1", usuario }));
    let resolveRefresh;
    fetchMock.mockImplementation(() => new Promise((resolve) => { resolveRefresh = resolve; }));
    renderApp();

    expect(screen.getByRole("status")).toHaveTextContent("Restaurando sessão…");
    expect(screen.queryByText("Tela de login")).not.toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(`${apiBaseUrl}/auth/refresh`, expect.anything()));

    await act(async () => resolveRefresh(json(200, { token: jwt(), refreshToken: "r2", usuario })));
    expect(await screen.findByText("Painel")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the user signed in when the restore fails because of the network", async () => {
    localStorage.setItem("fumigadoc.auth", JSON.stringify({ refreshToken: "r1", usuario }));
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderApp();
    expect(await screen.findByText("Painel")).toBeInTheDocument();
  });

  it("goes to the login page when the refresh token is rejected", async () => {
    localStorage.setItem("fumigadoc.auth", JSON.stringify({ refreshToken: "r1", usuario }));
    fetchMock.mockResolvedValue(json(401, { mensagem: "Sessão inválida ou expirada." }));
    renderApp();
    expect(await screen.findByText("Tela de login")).toBeInTheDocument();
    expect(localStorage.getItem("fumigadoc.auth")).toBeNull();
  });
});

describe("AuthProvider logout", () => {
  function seedUserData() {
    authStore.set({ token: jwt(), refreshToken: "r1", usuario });
    localStorage.setItem("fumigadoc.draft.u.u1.relatorio.novo", "{}");
    localStorage.setItem("fumigadoc.relatorio.preferencias.u1", "{}");
    localStorage.setItem("biosafe-theme", "dark");
    queryClient.setQueryData(["relatorios"], { itens: [1] });
  }

  function expectUserDataCleared() {
    expect(localStorage.getItem("fumigadoc.auth")).toBeNull();
    expect(localStorage.getItem("fumigadoc.draft.u.u1.relatorio.novo")).toBeNull();
    expect(localStorage.getItem("fumigadoc.relatorio.preferencias.u1")).toBeNull();
    expect(localStorage.getItem("biosafe-theme")).toBe("dark");
    expect(queryClient.getQueryData(["relatorios"])).toBeUndefined();
  }

  it("revokes the refresh token before clearing local data", async () => {
    seedUserData();
    let resolveLogout;
    fetchMock.mockImplementation(() => new Promise((resolve) => { resolveLogout = resolve; }));
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Sair" }));
    expect(fetchMock).toHaveBeenCalledWith(`${apiBaseUrl}/auth/logout`, expect.objectContaining({ method: "POST", body: JSON.stringify({ refreshToken: "r1" }) }));
    expect(localStorage.getItem("fumigadoc.auth")).not.toBeNull();

    await act(async () => resolveLogout(json(204)));
    expect(await screen.findByText("Tela de login")).toBeInTheDocument();
    expectUserDataCleared();
  });

  it("still clears local data when the logout request fails", async () => {
    seedUserData();
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const user = userEvent.setup();
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Sair" }));
    expect(await screen.findByText("Tela de login")).toBeInTheDocument();
    expectUserDataCleared();
  });

  it("gives up on the logout request after 3 seconds", async () => {
    seedUserData();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fetchMock.mockImplementation((url, init) => new Promise((_, reject) => {
      init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderApp();

    await user.click(await screen.findByRole("button", { name: "Sair" }));
    expect(screen.queryByText("Tela de login")).not.toBeInTheDocument();
    await act(async () => vi.advanceTimersByTime(3000));
    expect(await screen.findByText("Tela de login")).toBeInTheDocument();
    expectUserDataCleared();
  });
});
