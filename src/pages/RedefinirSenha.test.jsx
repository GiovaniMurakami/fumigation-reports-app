import { screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { redefinirSenha } from "../services/authApi";
import { authStore } from "../services/httpClient";
import { renderUi } from "../test/render";
import { RedefinirSenha } from "./RedefinirSenha";

vi.mock("../services/authApi", () => ({ redefinirSenha: vi.fn(), logout: vi.fn() }));

function renderPage(url) {
  const router = createMemoryRouter(
    [
      { path: "/redefinir-senha", element: <RedefinirSenha /> },
      { path: "/login", element: <p>Tela de login</p> },
    ],
    { initialEntries: [url] },
  );
  return { ...renderUi(<AuthProvider><RouterProvider router={router} /></AuthProvider>), router };
}

beforeEach(() => {
  vi.clearAllMocks();
  authStore.clear();
});

describe("RedefinirSenha", () => {
  it("removes the token from the URL and still submits it", async () => {
    redefinirSenha.mockResolvedValue({ mensagem: "Senha redefinida." });
    const { user, router } = renderPage("/redefinir-senha?token=abc123");

    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(router.state.location.pathname).toBe("/redefinir-senha");

    await user.type(screen.getByLabelText(/^Nova senha/), "SenhaForte123!");
    await user.type(screen.getByLabelText(/^Confirmar senha/), "SenhaForte123!");
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    await waitFor(() => expect(redefinirSenha).toHaveBeenCalledWith({ token: "abc123", senha: "SenhaForte123!" }));
  });

  it("shows an error when the link has no token", () => {
    renderPage("/redefinir-senha");
    expect(screen.getByText(/Link inválido ou incompleto/)).toBeInTheDocument();
  });
});
