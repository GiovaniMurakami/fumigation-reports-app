import { screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../context/AuthContext";
import { SESSION_REASON_KEY } from "../../context/session";
import { Login } from "../../pages/Login";
import * as authApi from "../../services/authApi";
import { renderUi } from "../../test/render";

vi.mock("../../services/authApi", () => ({
  login: vi.fn(),
  logout: vi.fn().mockResolvedValue(null),
  cadastro: vi.fn(),
  esqueciSenha: vi.fn(),
  redefinirSenha: vi.fn(),
}));

const renderLogin = () => renderUi(
  <MemoryRouter initialEntries={["/login"]}>
    <AuthProvider>
      <Login />
    </AuthProvider>
  </MemoryRouter>,
);

describe("Login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it("validates e-mail format and password length inline before calling the API", async () => {
    const { user } = renderLogin();
    const email = screen.getByRole("textbox", { name: "E-mail" });
    const senha = screen.getByLabelText(/^Senha/);

    expect(email).toHaveAttribute("autocomplete", "email");
    expect(senha).toHaveAttribute("autocomplete", "current-password");

    await user.type(email, "ana@");
    await user.tab();
    expect(await screen.findByText(/Informe um e-mail válido/)).toBeInTheDocument();

    await user.type(senha, "1234");
    await user.click(screen.getByRole("button", { name: "Entrar na plataforma" }));
    expect(await screen.findByText("A senha precisa ter pelo menos 8 caracteres.")).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();

    await user.type(email, "cliente.com");
    expect(screen.queryByText(/Informe um e-mail válido/)).not.toBeInTheDocument();
    await user.type(senha, "5678");
    expect(screen.queryByText("A senha precisa ter pelo menos 8 caracteres.")).not.toBeInTheDocument();

    authApi.login.mockRejectedValue(new Error("Credenciais inválidas."));
    await user.click(screen.getByRole("button", { name: "Entrar na plataforma" }));
    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith({ email: "ana@cliente.com", senha: "12345678" }));
    expect(await screen.findByText("Credenciais inválidas.")).toBeInTheDocument();
  });

  it("toggles password visibility", async () => {
    const { user } = renderLogin();
    const senha = screen.getByLabelText(/^Senha/);
    expect(senha).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(senha).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Ocultar senha" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the session-expired notice once", () => {
    window.sessionStorage.setItem(SESSION_REASON_KEY, "expired");
    renderLogin();
    expect(screen.getByText("Sua sessão expirou. Entre novamente para continuar.")).toBeInTheDocument();
    expect(window.sessionStorage.getItem(SESSION_REASON_KEY)).toBeNull();
  });
});
