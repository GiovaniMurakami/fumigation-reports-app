import { screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard } from "../../pages/Dashboard";
import * as pacotesApi from "../../services/pacotesApi";
import * as relatoriosApi from "../../services/relatoriosApi";
import { renderUi } from "../../test/render";

const mocks = vi.hoisted(() => ({ auth: null }));

vi.mock("../../services/relatoriosApi", () => ({
  listar: vi.fn(),
  listarPastas: vi.fn(),
  listarSemanais: vi.fn(),
  listarDiarios: vi.fn(),
}));
vi.mock("../../services/pacotesApi", () => ({
  compartilharPacoteSemanal: vi.fn(),
  revogarPacoteSemanal: vi.fn(),
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ auth: mocks.auth }) }));
vi.mock("../Layout", () => ({ Layout: ({ children }) => children }));

const PASTAS = {
  pastas: [
    { tipoControle: "Carregamento", total: 3, latestDate: "2026-12-09T10:00:00Z", cover: "" },
    { tipoControle: "Fumigação", total: 4, latestDate: "2026-12-08T10:00:00Z", cover: "" },
  ],
};

const REPORT = { id: "r1", numeroOs: "OS-1", tipoControle: "Fumigação", dataTratamento: "2026-12-08T10:00:00Z", fotos: [] };

const diarios = (tipoControle) => ({
  total: 3,
  dias: [
    {
      dayKey: "2026-12-09",
      weekKey: "dia:2026-12-09",
      label: "09/12/2026",
      inicio: "2026-12-09",
      fim: "2026-12-09",
      total: 3,
      clientes: tipoControle === "Carregamento"
        ? [
          { cliente: "Zeta Grãos", total: 1, itens: [{ id: "z1" }] },
          { cliente: "Água Branca", total: 2, itens: [{ id: "a1" }, { id: "a2" }] },
        ]
        : [{ cliente: "Fumi Cliente", total: 1, itens: [{ id: "f1" }] }],
    },
  ],
});

const SEMANAIS = {
  semanas: [
    {
      weekKey: "2026-W50",
      inicio: "2026-12-07",
      fim: "2026-12-13",
      total: 3,
      empresas: [{
        clientes: [
          {
            cliente: "Água Branca",
            tipos: [
              { tipoControle: "Carregamento", total: 1, itens: [{ id: "c1", numeroOs: "OS-C1" }] },
              { tipoControle: "Fumigação", total: 2, itens: [{ id: "r2", numeroOs: "OS-2" }, { id: "r1", numeroOs: "OS-1" }] },
            ],
          },
          {
            cliente: "Zeta Grãos",
            tipos: [{ tipoControle: "Fumigação", total: 1, itens: [{ id: "r3", numeroOs: "OS-3" }] }],
          },
        ],
      }],
    },
  ],
};

function setup(role = "admin") {
  mocks.auth = { usuario: { role, empresa: "Bio", tiposControle: [] } };
  return renderUi(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  relatoriosApi.listarPastas.mockResolvedValue(PASTAS);
  relatoriosApi.listar.mockImplementation(async ({ tipoControle }) => ({
    itens: [{ ...REPORT, tipoControle: tipoControle || REPORT.tipoControle }],
    paginacao: { pagina: 1, limite: 20, total: 1, totalPaginas: 1, temProximaPagina: false, temPaginaAnterior: false },
  }));
  relatoriosApi.listarDiarios.mockImplementation(async ({ tipoControle }) => diarios(tipoControle));
  relatoriosApi.listarSemanais.mockResolvedValue(SEMANAIS);
  pacotesApi.compartilharPacoteSemanal.mockImplementation(async ({ relatorioIds }) => ({ url: "https://app/pacote/tk", total: relatorioIds.length }));
  pacotesApi.revogarPacoteSemanal.mockResolvedValue({});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("Dashboard", () => {
  it("loads only the queries of the active view", async () => {
    const { user } = setup();
    expect(await screen.findByRole("button", { name: "Abrir pasta Fumigação" })).toBeInTheDocument();
    expect(relatoriosApi.listar).toHaveBeenCalledWith(expect.objectContaining({ ordenar: "criados", limite: 9 }));
    expect(relatoriosApi.listarDiarios).not.toHaveBeenCalled();
    expect(relatoriosApi.listarSemanais).not.toHaveBeenCalled();

    await user.click(screen.getByRole("tab", { name: "Por dia" }));
    expect(await screen.findByRole("heading", { name: "Carregamento por dia" })).toBeInTheDocument();
    expect(relatoriosApi.listarDiarios).toHaveBeenCalledWith({ tipoControle: "Carregamento" });
    expect(relatoriosApi.listarSemanais).not.toHaveBeenCalled();

    await user.click(screen.getByRole("tab", { name: "Por semana" }));
    expect(await screen.findByRole("heading", { name: "Carregamento por semana" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /07\/12\/2026 – 13\/12\/2026/ })).toBeInTheDocument();
    expect(relatoriosApi.listarSemanais).toHaveBeenCalledWith({});

    await user.click(screen.getByRole("tab", { name: "Todos" }));
    expect(await screen.findByRole("heading", { name: "Carregamento — todos" })).toBeInTheDocument();
    expect(relatoriosApi.listarDiarios).toHaveBeenCalled();
  });

  it("opens a folder with its paginated reports and goes back", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Abrir pasta Fumigação" }));
    expect(await screen.findByRole("heading", { level: 2, name: "Fumigação" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver relatório/ })).toHaveAttribute("href", "/relatorios/r1");
    expect(relatoriosApi.listar).toHaveBeenCalledWith({ tipoControle: "Fumigação", pagina: 1, limite: 20 });
    expect(screen.getByRole("tablist", { hidden: true })).toHaveClass("hidden");
    await user.click(screen.getByRole("button", { name: "Voltar às pastas" }));
    expect(await screen.findByRole("heading", { name: "Pastas de relatórios" })).toBeInTheDocument();
  });

  it("changes the daily tipoControle with the pills", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Por dia" }));
    const fumigacao = await screen.findByRole("radio", { name: /Fumigação/ });
    expect(screen.getByRole("radio", { name: /Carregamento/ })).toHaveAttribute("aria-checked", "true");
    await user.click(fumigacao);
    expect(await screen.findByRole("heading", { name: "Fumigação por dia" })).toBeInTheDocument();
    expect(relatoriosApi.listarDiarios).toHaveBeenLastCalledWith({ tipoControle: "Fumigação" });
    expect(await screen.findByRole("checkbox", { name: "Fumi Cliente" })).toBeInTheDocument();
  });

  it("shares a daily package for one client", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Por dia" }));
    const copy = await screen.findByRole("button", { name: "Copiar pacote" });
    expect(copy).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: "Água Branca" }));
    expect(screen.getByText("1 cliente · 2 carregamentos")).toBeInTheDocument();
    await user.click(copy);

    expect(await screen.findByText("Link do pacote (2 carregamentos) copiado.")).toBeInTheDocument();
    expect(pacotesApi.compartilharPacoteSemanal).toHaveBeenCalledWith({
      weekKey: "dia:2026-12-09",
      inicio: "2026-12-09",
      fim: "2026-12-09",
      tipoControle: "Carregamento",
      cliente: "Água Branca",
      relatorioIds: ["a1", "a2"],
    });
    expect(await navigator.clipboard.readText()).toBe(
      "Carregamento — Água Branca — Bio Safe Pest\nDia: 09/12/2026\nTotal: 2 carregamentos\nPacote: https://app/pacote/tk",
    );
    expect(screen.getByRole("button", { name: "Copiado" })).toBeInTheDocument();
  });

  it("selects all clients and shares a multi-client package on WhatsApp", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Por dia" }));
    await user.click(await screen.findByRole("checkbox", { name: "Selecionar todos os clientes" }));
    expect(screen.getByRole("checkbox", { name: "Zeta Grãos" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Água Branca" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "WhatsApp" }));
    expect(await screen.findByText("Pacote pronto. Clique para abrir o WhatsApp.")).toBeInTheDocument();
    expect(pacotesApi.compartilharPacoteSemanal).toHaveBeenCalledWith(expect.objectContaining({
      weekKey: "dia:2026-12-09:sel:agua-branca+zeta-graos",
      cliente: "",
      relatorioIds: ["z1", "a1", "a2"],
    }));
    const link = screen.getByRole("link", { name: "Abrir WhatsApp" });
    expect(link.getAttribute("href")).toBe(open.mock.calls[0][0]);
    expect(decodeURIComponent(link.getAttribute("href"))).toContain("*Clientes:* Água Branca, Zeta Grãos");

    await user.click(screen.getByRole("button", { name: "Revogar" }));
    expect(await screen.findByText("Pacote revogado. O link público deixou de funcionar.")).toBeInTheDocument();
    expect(pacotesApi.revogarPacoteSemanal).toHaveBeenCalledWith({
      weekKey: "dia:2026-12-09:sel:agua-branca+zeta-graos",
      tipoControle: "Carregamento",
      cliente: "",
    });
    expect(screen.getByRole("checkbox", { name: "Zeta Grãos" })).toBeChecked();
  });

  it("hides daily package actions for read-only users", async () => {
    const { user } = setup("cliente");
    expect(await screen.findByText("Seu perfil possui permissão somente de leitura.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Novo relatório" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Por dia" }));
    await screen.findByRole("checkbox", { name: "Zeta Grãos" });
    expect(screen.queryByRole("button", { name: "Copiar pacote" })).not.toBeInTheDocument();
  });

  it("shares and revokes a weekly package for selected clients", async () => {
    vi.spyOn(window, "open").mockReturnValue({});
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Por semana" }));
    expect(await screen.findByRole("heading", { name: "Carregamento por semana" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Fumigação/ }));
    expect(await screen.findByRole("heading", { name: "Fumigação por semana" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Água Branca" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Zeta Grãos" })).toBeInTheDocument();

    const copy = screen.getByRole("button", { name: "Copiar pacote" });
    expect(copy).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Água Branca" }));
    await user.click(screen.getByRole("button", { name: "WhatsApp" }));
    expect(await screen.findByText("Pacote com 2 relatórios enviado ao WhatsApp.")).toBeInTheDocument();
    expect(pacotesApi.compartilharPacoteSemanal).toHaveBeenCalledWith({
      weekKey: "2026-W50",
      inicio: "2026-12-07",
      fim: "2026-12-13",
      tipoControle: "Fumigação",
      cliente: "Água Branca",
      relatorioIds: ["r2", "r1"],
    });

    await user.click(screen.getByRole("button", { name: "Revogar" }));
    expect(await screen.findByText("Pacote revogado. O link público deixou de funcionar.")).toBeInTheDocument();
    expect(pacotesApi.revogarPacoteSemanal).toHaveBeenCalledWith({
      weekKey: "2026-W50",
      tipoControle: "Fumigação",
      cliente: "Água Branca",
    });
  });

  it("shares and revokes a consolidated package on Todos with a custom period", async () => {
    relatoriosApi.listarDiarios.mockImplementation(async ({ tipoControle, dataInicio, dataFim }) => {
      const base = diarios(tipoControle);
      if (tipoControle !== "Carregamento") return base;
      const comSemCliente = {
        total: 4,
        dias: [
          ...base.dias,
          {
            dayKey: "2026-12-01",
            weekKey: "dia:2026-12-01",
            label: "01/12/2026",
            inicio: "2026-12-01",
            fim: "2026-12-01",
            total: 1,
            clientes: [{ cliente: "Sem cliente", total: 1, itens: [{ id: "s1" }] }],
          },
        ],
      };
      if (!dataInicio && !dataFim) return comSemCliente;
      expect(dataInicio).toBe("2026-12-01");
      expect(dataFim).toBe("2026-12-09");
      return comSemCliente;
    });
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Todos" }));
    expect(await screen.findByRole("heading", { name: "Carregamento — todos" })).toBeInTheDocument();

    const de = screen.getByLabelText("De");
    const ate = screen.getByLabelText("Até");
    await user.clear(de);
    await user.type(de, "01/12/2026");
    await user.clear(ate);
    await user.type(ate, "09/12/2026");
    await user.click(screen.getByRole("button", { name: "Aplicar período" }));

    expect(await screen.findByRole("button", { name: /01\/12\/2026 – 09\/12\/2026/ })).toBeInTheDocument();
    expect(relatoriosApi.listarDiarios).toHaveBeenCalledWith(expect.objectContaining({
      tipoControle: "Carregamento",
      dataInicio: "2026-12-01",
      dataFim: "2026-12-09",
    }));
    expect(screen.getByRole("checkbox", { name: "Sem cliente" })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Água Branca" }));
    await user.click(screen.getByRole("checkbox", { name: "Sem cliente" }));
    await user.click(screen.getByRole("button", { name: "Copiar pacote" }));

    expect(await screen.findByText("Link do pacote (3 carregamentos) copiado.")).toBeInTheDocument();
    expect(pacotesApi.compartilharPacoteSemanal).toHaveBeenCalledWith({
      weekKey: "todos:carregamento:2026-12-01_2026-12-09:sel:agua-branca+sem-cliente",
      inicio: "2026-12-01",
      fim: "2026-12-09",
      tipoControle: "Carregamento",
      cliente: "",
      relatorioIds: ["a1", "a2", "s1"],
    });
    expect(await navigator.clipboard.readText()).toContain("Todos: 01/12/2026 – 09/12/2026");

    await user.click(screen.getByRole("button", { name: "Revogar" }));
    expect(await screen.findByText("Pacote revogado. O link público deixou de funcionar.")).toBeInTheDocument();
    expect(pacotesApi.revogarPacoteSemanal).toHaveBeenCalledWith({
      weekKey: "todos:carregamento:2026-12-01_2026-12-09:sel:agua-branca+sem-cliente",
      tipoControle: "Carregamento",
      cliente: "",
    });
  });

  it("shares only the reports picked inside a client on Todos", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Todos" }));
    expect(await screen.findByRole("heading", { name: "Carregamento — todos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar pacote" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Ver relatórios de Água Branca" }));
    await user.click(screen.getByRole("checkbox", { name: "Registro a2 de Água Branca" }));
    expect(screen.getByText("1 de 2 carregamentos")).toBeInTheDocument();
    expect(screen.getByText("1 carregamento · 1 cliente")).toBeInTheDocument();

    await user.click(await screen.findByRole("checkbox", { name: "Zeta Grãos" }));
    await user.click(screen.getByRole("button", { name: "Copiar pacote" }));

    expect(await screen.findByText("Link do pacote (2 carregamentos) copiado.")).toBeInTheDocument();
    const [chamada] = pacotesApi.compartilharPacoteSemanal.mock.calls[0];
    expect(chamada).toMatchObject({
      tipoControle: "Carregamento",
      cliente: "",
      relatorioIds: ["a2", "z1"],
    });
    expect(chamada.weekKey).toMatch(/^todos:carregamento:ids:2-[a-z0-9]+$/);
    expect(await navigator.clipboard.readText()).toContain("2 carregamentos selecionados");

    await user.click(screen.getByRole("button", { name: "Revogar" }));
    expect(pacotesApi.revogarPacoteSemanal).toHaveBeenCalledWith({
      weekKey: chamada.weekKey,
      tipoControle: "Carregamento",
      cliente: "",
    });

    await user.click(screen.getByRole("checkbox", { name: "Selecionar todos os carregamentos" }));
    // the group header repeats the same totals, so both lines are expected
    expect(screen.getAllByText("3 carregamentos · 2 clientes")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Expandir todos" }));
    expect(screen.getByRole("checkbox", { name: "Registro a1 de Água Branca" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Recolher todos" }));
    expect(screen.queryByRole("checkbox", { name: "Registro a1 de Água Branca" })).not.toBeInTheDocument();
  });

  it("combines several types on Todos into one package", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Todos" }));
    expect(await screen.findByRole("heading", { name: "Carregamento — todos" })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: /^Fumigação/ }));
    expect(await screen.findByRole("heading", { name: "Carregamento + Fumigação — todos" })).toBeInTheDocument();
    expect(relatoriosApi.listarDiarios).toHaveBeenCalledWith({ tipoControle: "Fumigação" });
    expect(screen.getByRole("checkbox", { name: /^Carregamento/ })).toHaveAttribute("aria-checked", "true");

    await user.click(await screen.findByRole("button", { name: "Ver relatórios de Fumi Cliente" }));
    expect(screen.getByRole("checkbox", { name: "Registro f1 de Fumi Cliente" })).toHaveAccessibleDescription("Fumigação");
    await user.click(screen.getByRole("checkbox", { name: "Selecionar todos os relatórios" }));
    await user.click(screen.getByRole("button", { name: "Copiar pacote" }));

    expect(await screen.findByText("Link do pacote (4 relatórios) copiado.")).toBeInTheDocument();
    expect(pacotesApi.compartilharPacoteSemanal).toHaveBeenCalledWith(expect.objectContaining({
      tipoControle: "Carregamento + Fumigação",
      tiposControle: ["Carregamento", "Fumigação"],
      cliente: "",
      relatorioIds: ["a1", "a2", "f1", "z1"],
    }));

    await user.click(screen.getByRole("checkbox", { name: /^Carregamento/ }));
    expect(await screen.findByRole("heading", { name: "Fumigação — todos" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /^Fumigação/ }));
    expect(screen.getByRole("heading", { name: "Fumigação — todos" })).toBeInTheDocument();
  });

  it("shows share errors in the notice", async () => {
    pacotesApi.compartilharPacoteSemanal.mockRejectedValue(new Error("Sem permissão"));
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Por semana" }));
    await user.click(await screen.findByRole("checkbox", { name: "Água Branca" }));
    await user.click(screen.getByRole("button", { name: "Copiar pacote" }));
    expect(await screen.findByText("Sem permissão")).toBeInTheDocument();
  });

  it("shows an error with retry when a query fails", async () => {
    relatoriosApi.listarSemanais.mockRejectedValueOnce(new Error("Servidor indisponível"));
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "Por semana" }));
    expect(await screen.findByText("Servidor indisponível")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByRole("heading", { name: "Carregamento por semana" })).toBeInTheDocument();
    expect(relatoriosApi.listarSemanais).toHaveBeenCalledTimes(2);
  });

  it("applies filters on submit and clears them", async () => {
    const { user } = setup();
    await screen.findByRole("button", { name: "Abrir pasta Fumigação" });
    await user.type(screen.getByRole("searchbox", { name: "Buscar relatórios" }), "  OS-9 ");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await waitFor(() => expect(relatoriosApi.listarPastas).toHaveBeenLastCalledWith({ lote: "OS-9" }));
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(screen.getByRole("searchbox", { name: "Buscar relatórios" })).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Limpar" })).not.toBeInTheDocument();
  });
  it("restores filters, tab, type and selection after leaving the page and coming back", async () => {
    const first = setup();
    await first.user.type(await screen.findByRole("searchbox", { name: "Buscar relatórios" }), "OS-9");
    await first.user.click(screen.getByRole("button", { name: "Buscar" }));
    await first.user.click(screen.getByRole("tab", { name: "Por dia" }));
    await first.user.click(await screen.findByRole("radio", { name: /Fumigação/ }));
    await first.user.click(await screen.findByRole("checkbox", { name: "Fumi Cliente" }));
    first.unmount();

    setup();
    expect(await screen.findByRole("heading", { name: "Fumigação por dia" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Por dia" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("searchbox", { name: "Buscar relatórios" })).toHaveValue("OS-9");
    expect(await screen.findByRole("checkbox", { name: "Fumi Cliente" })).toBeChecked();
  });
});
