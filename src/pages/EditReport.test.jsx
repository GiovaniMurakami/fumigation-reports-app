import { act, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "../components/ui";
import { AuthProvider } from "../context/AuthContext";
import { listarClientes, listarFuncionarios, obterCadastrosGlobais } from "../services/cadastrosApi";
import { listarEmpresas } from "../services/empresasApi";
import { listarEstoqueDisponivel } from "../services/estoqueApi";
import { authStore } from "../services/httpClient";
import { atualizar, buscar } from "../services/relatoriosApi";
import { renderUi } from "../test/render";
import { EditReport } from "./EditReport";

vi.mock("../services/empresasApi", () => ({ listarEmpresas: vi.fn() }));
vi.mock("../services/cadastrosApi", () => ({
  listarClientes: vi.fn(),
  listarFuncionarios: vi.fn(),
  obterCadastrosGlobais: vi.fn(),
}));
vi.mock("../services/estoqueApi", () => ({ listarEstoqueDisponivel: vi.fn() }));
vi.mock("../services/relatoriosApi", () => ({ buscar: vi.fn(), atualizar: vi.fn() }));

const REPORT = {
  id: "r1",
  numeroOs: "OS-100326/001",
  empresa: "Agro Sul",
  tipoControle: "Carregamento",
  cliente: "Cooperativa",
  produto: "Soja",
  placaVeiculo: "ABC1D23",
  dataTratamento: "2026-03-10T11:00:00.000Z",
  lotes: ["LT-1", "OS-100326/001"],
  lotesQuantidades: [{ lote: "LT-1", quantidade: "10 t" }],
  assinaturaIds: ["s1"],
  dados: {
    Data: "2026-03-10T08:00",
    Cliente: "Cooperativa",
    Produto: "Soja",
    Lotes: ["LT-1"],
    "Lotes / quantidades": [{ lote: "LT-1", quantidade: "10 t" }],
    "Placa do veículo": "ABC1D23",
    Observação: "",
  },
  fotos: [{ url: "https://cdn/a.webp", chave: "a", nome: "a.webp", contentType: "image/webp" }],
};

function renderEdit() {
  authStore.set({ token: "t", refreshToken: "r", usuario: { id: "u1", nome: "Admin", role: "admin" } });
  const router = createMemoryRouter(
    [
      { path: "/relatorios/:id/editar", element: <EditReport /> },
      { path: "/relatorios/:id", element: <p>Página do relatório</p> },
    ],
    { initialEntries: ["/relatorios/r1/editar"] },
  );
  const result = renderUi(
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AuthProvider>,
  );
  return { ...result, router };
}

beforeEach(() => {
  vi.clearAllMocks();
  authStore.clear();
  buscar.mockResolvedValue(REPORT);
  listarEmpresas.mockResolvedValue({ itens: [{ id: "e1", nome: "Agro Sul", unidades: [], areasSetores: [] }] });
  listarFuncionarios.mockResolvedValue({ itens: [] });
  listarClientes.mockResolvedValue({ itens: [{ id: "c1", nome: "Cooperativa" }] });
  obterCadastrosGlobais.mockResolvedValue({ cadastro: { assinaturas: [{ id: "s1", nome: "Rita", cargo: "RT" }] } });
  listarEstoqueDisponivel.mockResolvedValue({ itens: [] });
});

describe("EditReport", () => {
  it("does not call the API when nothing changed", async () => {
    const { user } = renderEdit();
    await user.click(await screen.findByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("Página do relatório")).toBeInTheDocument();
    expect(atualizar).not.toHaveBeenCalled();
    expect(screen.getByText("Nenhuma alteração para salvar.")).toBeInTheDocument();
  });

  it("sends only the changed fields", async () => {
    atualizar.mockResolvedValue({ ...REPORT, produto: "Milho" });
    const { user } = renderEdit();
    const produto = await screen.findByLabelText("Produto");
    await user.clear(produto);
    await user.type(produto, "Milho");
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(atualizar).toHaveBeenCalledTimes(1));
    const [id, body] = atualizar.mock.calls[0];
    expect(id).toBe("r1");
    expect(body.produto).toBe("Milho");
    expect(body.dados.Produto).toBe("Milho");
    expect(body.fotos).toEqual(REPORT.fotos);
    expect(body).not.toHaveProperty("cliente");
    expect(await screen.findByText("Página do relatório")).toBeInTheDocument();
  });

  it("asks before leaving with unsaved changes on in-app navigation", async () => {
    const { user, router } = renderEdit();
    const produto = await screen.findByLabelText("Produto");
    await user.type(produto, " extra");

    act(() => { router.navigate("/relatorios/r1"); });
    expect(await screen.findByRole("dialog", { name: "Sair sem salvar?" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/relatorios/r1/editar");

    await user.click(screen.getByRole("button", { name: "Continuar editando" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByLabelText("Produto")).toHaveValue("Soja extra");

    act(() => { router.navigate("/relatorios/r1"); });
    await user.click(await screen.findByRole("button", { name: "Sair" }));
    expect(await screen.findByText("Página do relatório")).toBeInTheDocument();
  });
});
