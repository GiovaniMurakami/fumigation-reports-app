import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../../context/AuthContext";
import { createInitialValues, MESSAGES } from "../../../domain/relatorio";
import { listarClientes, listarFuncionarios, obterCadastrosGlobais } from "../../../services/cadastrosApi";
import { listarEmpresas } from "../../../services/empresasApi";
import { listarEstoqueDisponivel } from "../../../services/estoqueApi";
import { authStore } from "../../../services/httpClient";
import { renderUi } from "../../../test/render";
import { ReportForm } from "./ReportForm";

vi.mock("../../../services/empresasApi", () => ({ listarEmpresas: vi.fn() }));
vi.mock("../../../services/cadastrosApi", () => ({
  listarClientes: vi.fn(),
  listarFuncionarios: vi.fn(),
  obterCadastrosGlobais: vi.fn(),
}));
vi.mock("../../../services/estoqueApi", () => ({ listarEstoqueDisponivel: vi.fn() }));

const EMPRESA = { id: "e1", nome: "Agro Sul", unidades: ["Unidade Norte"], areasSetores: ["Armazém 2"] };

function loginAs(usuario) {
  authStore.set({ token: "t", refreshToken: "r", usuario });
}

function renderForm(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue({ id: "novo" });
  const onSubmitted = vi.fn();
  const utils = renderUi(
    <AuthProvider>
      <ReportForm mode="create" draftKey="relatorio.teste" onSubmit={onSubmit} onSubmitted={onSubmitted} onCancel={vi.fn()} {...props} />
    </AuthProvider>,
  );
  return { ...utils, onSubmit, onSubmitted };
}

beforeEach(() => {
  vi.clearAllMocks();
  authStore.clear();
  listarEmpresas.mockResolvedValue({ itens: [EMPRESA] });
  listarFuncionarios.mockResolvedValue({ itens: [{ id: "f1", nome: "Ana Lima" }] });
  listarClientes.mockResolvedValue({ itens: [{ id: "c1", nome: "Cooperativa" }] });
  obterCadastrosGlobais.mockResolvedValue({ cadastro: { assinaturas: [{ id: "s1", nome: "Rita", cargo: "RT" }] } });
  listarEstoqueDisponivel.mockResolvedValue({
    itens: [{ id: "st1", lote: "LT-77", quantidade: 1200, unidade: "kg", produto: "Soja" }],
  });
});

describe("ReportForm (create)", () => {
  it("requires lot rows for Carregamento and fills lote, quantidade and produto from stock", async () => {
    loginAs({ nome: "Bia", role: "funcionario", empresa: "Agro Sul" });
    const { user, onSubmit, onSubmitted } = renderForm();

    expect(screen.getByLabelText("Empresa")).toHaveValue("Agro Sul");
    await user.click(screen.getByRole("radio", { name: "Carregamento" }));
    expect(screen.queryByRole("combobox", { name: /Técnico|Realizado/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Salvar relatório" }));
    const summary = await screen.findByRole("alert");
    expect(within(summary).getByText(new RegExp(MESSAGES.lotesVazio))).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(await screen.findByRole("button", { name: "Selecionar do estoque" }));
    await user.click(screen.getByRole("button", { name: /LT-77/ }));
    expect(screen.getByLabelText("Lote 1")).toHaveValue("LT-77");
    expect(screen.getByLabelText("Quantidade")).toHaveValue("1200 kg");
    expect(screen.getByLabelText("Produto")).toHaveValue("Soja");
    await waitFor(() => expect(screen.queryByText(MESSAGES.lotesVazio)).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Salvar relatório" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const [values, extra] = onSubmit.mock.calls[0];
    expect(values).toMatchObject({
      empresa: "Agro Sul",
      tipoControle: "Carregamento",
      produto: "Soja",
      lotesQuantidades: [{ lote: "LT-77", quantidade: "1200 kg" }],
    });
    expect(extra).toEqual({ fotos: [] });
    await waitFor(() => expect(onSubmitted).toHaveBeenCalledWith({ id: "novo" }));
  });

  it("blocks Fumigação when dataFim is before dataInicio", async () => {
    const initialValues = {
      ...createInitialValues({ empresa: "Agro Sul", tipoControle: "Fumigação" }),
      dataInicio: "2026-03-10T08:00",
      dataFim: "2026-03-09T08:00",
    };
    const { user, onSubmit } = renderForm({ initialValues });

    await user.click(screen.getByRole("button", { name: "Salvar relatório" }));
    const summary = await screen.findByRole("alert");
    expect(within(summary).getByText(new RegExp(MESSAGES.dataFimAntes))).toBeInTheDocument();
    expect(screen.getByText(MESSAGES.dataFimAntes)).toHaveClass("text-danger");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("asks before switching controle when service data would be lost", async () => {
    const initialValues = {
      ...createInitialValues({ empresa: "Agro Sul", tipoControle: "Captura de pombos" }),
      quantidadeCapturado: "12",
    };
    const { user } = renderForm({ initialValues });

    await user.click(screen.getByRole("radio", { name: "Fumigação" }));
    const dialog = await screen.findByRole("dialog", { name: "Trocar o controle?" });
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByRole("radio", { name: "Captura de pombos" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText("Quantidade capturado")).toHaveValue("12");

    await user.click(screen.getByRole("radio", { name: "Fumigação" }));
    await user.click(await screen.findByRole("button", { name: "Trocar e apagar" }));
    await waitFor(() => expect(screen.getByRole("radio", { name: "Fumigação" })).toHaveAttribute("aria-checked", "true"));
    expect(screen.queryByLabelText("Quantidade capturado")).not.toBeInTheDocument();
    expect(screen.getByText("Data início")).toBeInTheDocument();
  });

  it("switches controle without asking when there is no service data", async () => {
    const { user } = renderForm({ initialValues: createInitialValues({ empresa: "Agro Sul", tipoControle: "Captura de pombos" }) });
    await user.click(screen.getByRole("radio", { name: "Fumigação" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Fumigação" })).toHaveAttribute("aria-checked", "true");
  });

  it("restores a saved draft and discards it on request", async () => {
    loginAs({ id: "u1", nome: "Bia", role: "admin" });
    const draftValues = {
      ...createInitialValues({ empresa: "Agro Sul", tipoControle: "Captura de pombos" }),
      quantidadeCapturado: "7",
    };
    localStorage.setItem("fumigadoc.draft.u.u1.relatorio.teste", JSON.stringify({ value: draftValues, savedAt: "2026-12-10T13:00:00.000Z" }));
    const { user } = renderForm();

    expect(screen.getByText("Rascunho restaurado")).toBeInTheDocument();
    expect(screen.getByLabelText("Quantidade capturado")).toHaveValue("7");

    await user.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.queryByText("Rascunho restaurado")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Quantidade capturado")).not.toBeInTheDocument();
    expect(localStorage.getItem("fumigadoc.draft.u.u1.relatorio.teste")).toBeNull();
  });

  it("ignores drafts saved by another user or before drafts were scoped", () => {
    loginAs({ id: "u2", nome: "Caio", role: "admin" });
    const draftValues = {
      ...createInitialValues({ empresa: "Agro Sul", tipoControle: "Captura de pombos" }),
      quantidadeCapturado: "7",
    };
    const saved = JSON.stringify({ value: draftValues, savedAt: "2026-12-10T13:00:00.000Z" });
    localStorage.setItem("fumigadoc.draft.u.u1.relatorio.teste", saved);
    localStorage.setItem("fumigadoc.draft.relatorio.teste", saved);
    renderForm();

    expect(screen.queryByText("Rascunho restaurado")).not.toBeInTheDocument();
    expect(localStorage.getItem("fumigadoc.draft.u.u1.relatorio.teste")).toBe(saved);
    expect(localStorage.getItem("fumigadoc.draft.relatorio.teste")).toBeNull();
  });

  it("maps API field errors onto the form", async () => {
    const error = Object.assign(new Error("Placa inválida."), { erros: { placaVeiculo: ["Placa inválida."] } });
    const initialValues = createInitialValues({ empresa: "Agro Sul", tipoControle: "Fumigação" });
    const { user } = renderForm({ initialValues, onSubmit: vi.fn().mockRejectedValue(error) });

    await user.click(screen.getByRole("button", { name: "Salvar relatório" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Placa do veículo" })).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getAllByText("Placa inválida.").length).toBeGreaterThanOrEqual(1);
  });
});
