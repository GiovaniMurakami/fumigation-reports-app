import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as empresasApi from "../../services/empresasApi";
import { renderUi } from "../../test/render";
import { CompanyEditor } from "./CompanyEditor";
import { NotificationRecipients } from "./NotificationRecipients";

vi.mock("../../services/empresasApi", () => ({
  listarEmpresas: vi.fn().mockResolvedValue({ itens: [] }),
  criarEmpresa: vi.fn(),
  atualizarEmpresa: vi.fn(),
}));

const empresa = {
  id: "e1",
  nome: "Ingredion",
  unidades: ["Balsa Nova"],
  areasSetores: ["Almoxarifado"],
  notificacoesEmail: { "Fumigação": ["qualidade@ingredion.com"] },
};

const saveButton = () => screen.getByRole("button", { name: /Salvar empresa/ });

describe("CompanyEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("tracks unsaved changes and saves the legacy payload with Salvar", async () => {
    empresasApi.atualizarEmpresa.mockImplementation(async (id, body) => ({ empresa: { id, ...body } }));
    const onDirtyChange = vi.fn();
    const onSaved = vi.fn();
    const { user } = renderUi(<CompanyEditor empresa={empresa} onDirtyChange={onDirtyChange} onSaved={onSaved} />);

    expect(saveButton()).toBeDisabled();
    expect(screen.queryByText(/Alterações não salvas/)).not.toBeInTheDocument();

    const nome = screen.getByRole("textbox", { name: "Nome da empresa" });
    await user.clear(nome);
    await user.type(nome, "  Ingredion Brasil ");
    await user.type(screen.getByRole("textbox", { name: "Unidade / cliente" }), "Mogi Guaçu{Enter}");

    expect(await screen.findByText(/Alterações não salvas/)).toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    expect(empresasApi.atualizarEmpresa).not.toHaveBeenCalled();

    await user.click(saveButton());

    await waitFor(() => expect(empresasApi.atualizarEmpresa).toHaveBeenCalledTimes(1));
    expect(empresasApi.atualizarEmpresa).toHaveBeenCalledWith("e1", {
      nome: "Ingredion Brasil",
      unidades: ["Balsa Nova", "Mogi Guaçu"],
      areasSetores: ["Almoxarifado"],
      notificacoesEmail: { "Fumigação": ["qualidade@ingredion.com"] },
    });
    expect(await screen.findByText("Empresa salva.")).toBeInTheDocument();
    expect(screen.queryByText(/Alterações não salvas/)).not.toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: "e1", nome: "Ingredion Brasil" }));
  });

  it("requires a name and shows the error inline", async () => {
    const { user } = renderUi(<CompanyEditor empresa={null} />);
    await user.click(saveButton());
    expect(await screen.findByText("Informe o nome da empresa.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nome da empresa" })).toHaveAttribute("aria-invalid", "true");
    expect(empresasApi.criarEmpresa).not.toHaveBeenCalled();
  });
});

describe("NotificationRecipients", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adds a recipient to the company draft without saving the company", async () => {
    const { user } = renderUi(<CompanyEditor empresa={empresa} />);
    const input = screen.getByRole("textbox", { name: "Carregamento" });
    await user.type(input, "Logistica@Ingredion.com{Enter}");

    const lista = await screen.findByRole("list", { name: "Carregamento" });
    expect(within(lista).getByText("logistica@ingredion.com")).toBeInTheDocument();
    expect(screen.getByText(/Alterações não salvas/)).toBeInTheDocument();
    expect(empresasApi.atualizarEmpresa).not.toHaveBeenCalled();
    expect(empresasApi.criarEmpresa).not.toHaveBeenCalled();
  });

  it("rejects invalid e-mails inline and reports valid ones through onChange", async () => {
    const onChange = vi.fn();
    const { user } = renderUi(<NotificationRecipients value={{}} onChange={onChange} tipos={["Fumigação"]} />);
    const input = screen.getByRole("textbox", { name: "Fumigação" });

    await user.type(input, "sem-arroba{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("Informe um e-mail válido");
    expect(onChange).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, "Cliente@Exemplo.com{Enter}");
    expect(onChange).toHaveBeenCalledWith({ "Fumigação": ["cliente@exemplo.com"] });
  });
});
