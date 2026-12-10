import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as usuariosApi from "../../services/usuariosApi";
import { renderUi } from "../../test/render";
import { UserAccessEditor } from "./UserAccessEditor";

vi.mock("../../services/usuariosApi", () => ({
  listarUsuarios: vi.fn().mockResolvedValue({ itens: [] }),
  validarUsuario: vi.fn(),
  excluirUsuario: vi.fn(),
}));

const empresas = [
  { id: "e1", nome: "Ingredion" },
  { id: "e2", nome: "Cargill" },
];

const pendente = { id: "u1", nome: "Ana Souza", email: "ana@cliente.com", role: "funcionario", status: "pendente", empresas: [], tiposControle: [] };

describe("UserAccessEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("requires at least one company for leitor without auto-selecting one, then sends the legacy payload", async () => {
    usuariosApi.validarUsuario.mockResolvedValue({ usuario: { ...pendente, role: "leitor", status: "ativo" } });
    const onSaved = vi.fn();
    const { user } = renderUi(
      <UserAccessEditor user={pendente} empresas={empresas} currentUserId="admin" onClose={() => {}} onSaved={onSaved} />,
    );

    await user.click(screen.getByRole("radio", { name: /Somente leitura/ }));

    expect(await screen.findByText("Escolha ao menos uma empresa para quem tem somente leitura.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Ingredion" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Cargill" })).not.toBeChecked();

    await user.click(screen.getByRole("button", { name: /Ativar usuário/ }));
    expect(usuariosApi.validarUsuario).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox", { name: "Cargill" }));
    expect(screen.queryByText("Escolha ao menos uma empresa para quem tem somente leitura.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ativar usuário/ }));
    await waitFor(() => expect(usuariosApi.validarUsuario).toHaveBeenCalledTimes(1));
    expect(usuariosApi.validarUsuario).toHaveBeenCalledWith("u1", { empresas: ["Cargill"], tiposControle: [], role: "leitor" });
    expect(onSaved).toHaveBeenCalledWith("Usuário ativado com o acesso definido.");
  });

  it("asks for a selection instead of auto-picking when 'Todos os relatórios' is turned off", async () => {
    const ativo = { ...pendente, status: "ativo" };
    const { user } = renderUi(<UserAccessEditor user={ativo} empresas={empresas} onClose={() => {}} />);

    await user.click(screen.getByRole("switch", { name: "Todos os relatórios" }));
    expect(await screen.findByText(/Marque ao menos um tipo/)).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox").every((box) => box.getAttribute("aria-checked") === "false")).toBe(true);
    expect(screen.getByText("Alterações não salvas.")).toBeInTheDocument();
  });

  it("does not offer self-deletion", () => {
    const self = { ...pendente, id: "admin", status: "ativo", role: "admin" };
    renderUi(<UserAccessEditor user={self} empresas={empresas} currentUserId="admin" onClose={() => {}} />);
    expect(screen.getByText("Excluir usuário").closest("button")).toBeDisabled();
    expect(screen.getByLabelText(/indisponível: Você não pode excluir o próprio usuário/)).toBeInTheDocument();
  });
});
