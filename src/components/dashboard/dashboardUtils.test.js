import { describe, expect, it } from "vitest";
import {
  buildAllGroup,
  buildAllShare,
  buildControlFolders,
  buildDailyGroups,
  buildDailyShare,
  buildOverviewFolders,
  buildWeeklyGroups,
  buildWeeklyShare,
  consolidateWeekTipos,
  countLabel,
  dailyPackageKey,
  dailyTipoOptions,
  dailyTotal,
  dailyUnit,
  hashIds,
  overviewTotal,
  paginacaoOf,
  pruneReportSelection,
  pruneSelection,
  reportIdsOf,
  resumoRelatorio,
  slugCliente,
  weekRangeLabel,
  whatsappLink,
} from "./dashboardUtils";

const report = (id, tipoControle, dataTratamento, foto) => ({
  id,
  tipoControle,
  dataTratamento,
  fotos: foto ? [{ url: foto }] : [],
});

describe("labels", () => {
  it("pluralizes units and counters", () => {
    expect(dailyUnit("Carregamento", 1)).toBe("carregamento");
    expect(dailyUnit("Carregamento", 2)).toBe("carregamentos");
    expect(dailyUnit("Fumigação", 0)).toBe("relatórios");
    expect(countLabel(1)).toBe("1 registro");
    expect(countLabel(3)).toBe("3 registros");
  });

  it("formats week ranges from calendar dates", () => {
    expect(weekRangeLabel("2026-12-07", "2026-12-13")).toBe("07/12/2026 – 13/12/2026");
    expect(weekRangeLabel("2026-12-07", "2026-12-07")).toBe("07/12/2026");
    expect(weekRangeLabel("", "")).toBe("Sem data");
  });

  it("slugs client names", () => {
    expect(slugCliente("Cooperativa São João")).toBe("cooperativa-sao-joao");
    expect(slugCliente("***")).toBe("cliente");
  });

  it("summarizes reports", () => {
    expect(resumoRelatorio({ lotesQuantidades: [{ lote: "L1", quantidade: "10" }, { lote: "", quantidade: "" }] })).toBe("L1: 10");
    expect(resumoRelatorio({ produto: "Fosfina" })).toBe("Fosfina");
    expect(resumoRelatorio({})).toBe("Sem unidade informada");
  });
});

describe("folders", () => {
  const reports = [
    report("1", "Fumigação", "2026-12-01T10:00:00Z"),
    report("2", "Fumigação", "2026-12-05T10:00:00Z", "f2.jpg"),
    report("3", "Arm. Feromônio - Epdópterus", "2026-12-03T10:00:00Z"),
  ];

  it("builds folders from reports, normalizing legacy type names", () => {
    const folders = buildControlFolders(reports);
    expect(folders).toEqual([
      { tipoControle: "Fumigação", total: 2, latestDate: "2026-12-05T10:00:00Z", cover: "f2.jpg" },
      { tipoControle: "Arm. Feromônio - Lepidópteros", total: 1, latestDate: "2026-12-03T10:00:00Z", cover: "" },
    ]);
  });

  it("prefers the aggregate, fills covers from latest and filters by access", () => {
    const pastas = [
      { tipoControle: "Fumigação", total: 5, latestDate: "x", cover: "" },
      { tipoControle: "Carregamento", total: 2, latestDate: "y", cover: "c.jpg" },
    ];
    const folders = buildOverviewFolders({ pastas, latest: reports, tiposControle: ["Fumigação"] });
    expect(folders).toEqual([{ tipoControle: "Fumigação", total: 5, latestDate: "x", cover: "f2.jpg" }]);
  });

  it("falls back to reports when the aggregate is missing or empty", () => {
    expect(buildOverviewFolders({ pastas: null, latest: [], fallbackItems: reports })).toHaveLength(2);
    expect(buildOverviewFolders({ pastas: [], latest: reports })).toHaveLength(2);
    expect(buildOverviewFolders({ pastas: [], latest: [] })).toEqual([]);
  });

  it("computes the overview total", () => {
    expect(overviewTotal({ pastas: [{ total: 3 }, { total: "2" }] })).toBe(5);
    expect(overviewTotal({ pastas: [], latestResponse: { itens: [{}], paginacao: { total: 7 } } })).toBe(7);
    expect(overviewTotal({ pastas: null, fallbackResponse: { itens: [{}, {}], paginacao: { total: 40 } } })).toBe(40);
    expect(overviewTotal({ pastas: null, fallbackResponse: { itens: [{}, {}] } })).toBe(2);
  });

  it("defaults paginacao when the API omits it", () => {
    expect(paginacaoOf({ itens: [{}, {}] }, 2, 20)).toEqual({
      pagina: 2, limite: 20, total: 2, totalPaginas: 1, temProximaPagina: false, temPaginaAnterior: true,
    });
  });
});

describe("weekly", () => {
  const semana = {
    weekKey: "2026-W50",
    inicio: "2026-12-07",
    fim: "2026-12-13",
    empresas: [
      {
        clientes: [
          {
            cliente: "Água Branca",
            tipos: [{ tipoControle: "Fumigação", total: 2, itens: [{ id: "b", numeroOs: "OS-2" }, { id: "a", numeroOs: "OS-1" }] }],
          },
          {
            cliente: "Zeta Grãos",
            tipos: [
              { tipoControle: "Fumigação", total: 1, itens: [{ id: "a", numeroOs: "OS-1" }] },
              { tipoControle: "Carregamento", total: 1, itens: [{ id: "c" }] },
            ],
          },
        ],
      },
    ],
  };

  it("consolidates types with unique, sorted O.S.", () => {
    expect(consolidateWeekTipos(semana)).toEqual([
      { tipoControle: "Fumigação", total: 3, itens: [{ id: "a", numeroOs: "OS-1" }, { id: "b", numeroOs: "OS-2" }] },
      { tipoControle: "Carregamento", total: 1, itens: [{ id: "c", numeroOs: "" }] },
    ]);
  });

  it("maps weeks into client groups for one type", () => {
    const [group] = buildWeeklyGroups([semana], "Fumigação");
    expect(group).toMatchObject({
      key: "2026-W50",
      weekKey: "2026-W50",
      label: "07/12/2026 – 13/12/2026",
      tipoControle: "Fumigação",
      totalReports: 3,
    });
    expect(group.clientes.map((cliente) => ({ chave: cliente.chave, total: cliente.total }))).toEqual([
      { chave: "Água Branca", total: 2 },
      { chave: "Zeta Grãos", total: 1 },
    ]);
    expect(buildWeeklyGroups([semana], "Carregamento")).toHaveLength(1);
    expect(buildWeeklyGroups([semana], "Inexistente")).toEqual([]);
  });

  it("builds the weekly package payloads and messages for selected clients", () => {
    const [group] = buildWeeklyGroups([semana], "Fumigação");
    const share = buildWeeklyShare(group, ["Água Branca"], "Fumigação");
    expect(share.key).toBe("2026-W50::sel");
    expect(share.shareParams).toEqual({
      weekKey: "2026-W50",
      inicio: "2026-12-07",
      fim: "2026-12-13",
      tipoControle: "Fumigação",
      cliente: "Água Branca",
      relatorioIds: ["b", "a"],
    });
    expect(share.revokeParams).toEqual({ weekKey: "2026-W50", tipoControle: "Fumigação", cliente: "Água Branca" });
    expect(share.messages("https://x/p", 2)).toEqual({
      texto: "Fumigação — Água Branca — Bio Safe Pest\nSemana: 07/12/2026 – 13/12/2026\nTotal: 2 relatórios\nPacote: https://x/p",
      whatsapp: "*Fumigação — Água Branca — Bio Safe Pest*\n*Semana:* 07/12/2026 – 13/12/2026\n*Total:* 2 relatórios\n*Pacote completo:* https://x/p",
    });

    const multi = buildWeeklyShare(group, ["Zeta Grãos", "Água Branca"], "Fumigação");
    expect(multi.shareParams.weekKey).toBe("2026-W50:sel:agua-branca+zeta-graos");
    expect(multi.shareParams.cliente).toBe("");
    expect(multi.messages("https://x/p", 3).texto).toContain("Clientes: Água Branca, Zeta Grãos");
  });
});

describe("daily", () => {
  const dias = [
    {
      dayKey: "2026-12-09",
      weekKey: "dia:2026-12-09",
      label: "09/12/2026",
      inicio: "2026-12-09",
      fim: "2026-12-09",
      total: 3,
      clientes: [
        { cliente: "Zeta Grãos", total: 1, itens: [{ id: "z1" }] },
        { cliente: "Água Branca", total: 2, itens: [{ id: "a1" }, { id: "a2" }] },
      ],
    },
  ];
  const [group] = buildDailyGroups(dias, "Carregamento");

  it("maps days into groups", () => {
    expect(group).toMatchObject({ key: "2026-12-09", weekKey: "dia:2026-12-09", totalReports: 3, tipoControle: "Carregamento" });
    expect(group.clientes.map((c) => c.chave)).toEqual(["Zeta Grãos", "Água Branca"]);
    expect(buildDailyGroups([{ dayKey: "2026-12-01" }], "X")[0].weekKey).toBe("dia:2026-12-01");
    expect(dailyTotal({ dias, total: 0 })).toBe(3);
  });

  it("uses the day key for one client and a :sel: slug for several", () => {
    expect(dailyPackageKey(group, ["Zeta Grãos"])).toEqual({ unicos: ["Zeta Grãos"], weekKey: "dia:2026-12-09", cliente: "Zeta Grãos" });
    expect(dailyPackageKey(group, ["Zeta Grãos", "Água Branca", "Zeta Grãos"])).toEqual({
      unicos: ["Água Branca", "Zeta Grãos"],
      weekKey: "dia:2026-12-09:sel:agua-branca+zeta-graos",
      cliente: "",
    });
  });

  it("builds single-client package payload and messages", () => {
    const share = buildDailyShare(group, ["Água Branca"], "Carregamento");
    expect(share.key).toBe("dia:2026-12-09::sel");
    expect(share.shareParams).toEqual({
      weekKey: "dia:2026-12-09", inicio: "2026-12-09", fim: "2026-12-09", tipoControle: "Carregamento", cliente: "Água Branca", relatorioIds: ["a1", "a2"],
    });
    expect(share.revokeParams).toEqual({ weekKey: "dia:2026-12-09", tipoControle: "Carregamento", cliente: "Água Branca" });
    expect(share.messages("u", 2).texto).toBe("Carregamento — Água Branca — Bio Safe Pest\nDia: 09/12/2026\nTotal: 2 carregamentos\nPacote: u");
  });

  it("builds multi-client package messages", () => {
    const share = buildDailyShare(group, ["Zeta Grãos", "Água Branca"], "Carregamento");
    expect(share.shareParams.relatorioIds).toEqual(["z1", "a1", "a2"]);
    expect(share.messages("u", 3).whatsapp).toBe(
      "*Carregamento — 2 clientes — Bio Safe Pest*\n*Dia:* 09/12/2026\n*Clientes:* Água Branca, Zeta Grãos\n*Total:* 3 carregamentos\n*Pacote completo:* u",
    );
    expect(buildDailyShare(group, [], "Fumigação").emptyError).toBe("Selecione ao menos um cliente com relatório.");
  });

  it("prunes selections of clients that disappeared", () => {
    expect(pruneSelection(["Zeta Grãos", "Sumiu", "Zeta Grãos"], group.clientes)).toEqual(["Zeta Grãos"]);
    expect(pruneSelection(undefined, group.clientes)).toEqual([]);
  });

  it("builds pill options keeping the selected type", () => {
    const options = dailyTipoOptions([{ tipoControle: "Fumigação", total: 4 }], "Carregamento");
    expect(options.map(({ value, count }) => [value, count])).toEqual([["Carregamento", undefined], ["Fumigação", 4]]);
    expect(options[1].tooltip).toBe("4 relatórios de Fumigação no filtro atual");
  });

  it("encodes WhatsApp links", () => {
    expect(whatsappLink("a b")).toBe("https://wa.me/?text=a%20b");
  });
});

describe("all (consolidated)", () => {
  const dias = [
    {
      dayKey: "2026-12-09",
      weekKey: "dia:2026-12-09",
      label: "09/12/2026",
      inicio: "2026-12-09",
      fim: "2026-12-09",
      total: 3,
      clientes: [
        { cliente: "Zeta Grãos", total: 1, itens: [{ id: "z1" }] },
        { cliente: "Água Branca", total: 2, itens: [{ id: "a1" }, { id: "a2" }] },
      ],
    },
    {
      dayKey: "2026-12-01",
      weekKey: "dia:2026-12-01",
      label: "01/12/2026",
      inicio: "2026-12-01",
      fim: "2026-12-01",
      total: 2,
      clientes: [
        { cliente: "Água Branca", total: 1, itens: [{ id: "a3" }] },
        { cliente: "Sem cliente", total: 1, itens: [{ id: "s1" }] },
      ],
    },
  ];

  it("merges clients across days including Sem cliente", () => {
    const group = buildAllGroup(dias, "Carregamento");
    expect(group).toMatchObject({
      weekKey: "todos:carregamento",
      label: "Todos os registros",
      inicio: "2026-12-01",
      fim: "2026-12-09",
      totalReports: 5,
      tipoControle: "Carregamento",
    });
    expect(group.clientes.map((c) => [c.chave, c.total])).toEqual([
      ["Água Branca", 3],
      ["Sem cliente", 1],
      ["Zeta Grãos", 1],
    ]);
    expect(buildAllGroup([], "Carregamento")).toBeNull();
  });

  it("uses the custom period in label, weekKey and package dates", () => {
    const group = buildAllGroup(dias, "Carregamento", { dataInicio: "2026-12-01", dataFim: "2026-12-09" });
    expect(group).toMatchObject({
      weekKey: "todos:carregamento:2026-12-01_2026-12-09",
      label: "01/12/2026 – 09/12/2026",
      inicio: "2026-12-01",
      fim: "2026-12-09",
    });
    const share = buildAllShare(group, ["a1", "a2", "a3"], "Carregamento");
    expect(share.shareParams.weekKey).toBe("todos:carregamento:2026-12-01_2026-12-09");
    expect(share.messages("u", 3).texto).toContain("Todos: 01/12/2026 – 09/12/2026");
  });

  it("builds share and revoke payloads for one and many clients", () => {
    const group = buildAllGroup(dias, "Carregamento");
    const single = buildAllShare(group, ["s1"], "Carregamento");
    expect(single.shareParams).toEqual({
      weekKey: "todos:carregamento",
      inicio: "2026-12-01",
      fim: "2026-12-09",
      tipoControle: "Carregamento",
      cliente: "Sem cliente",
      relatorioIds: ["s1"],
    });
    expect(single.messages("u", 1).texto).toContain("Todos: Todos os registros");

    const multi = buildAllShare(group, ["a1", "a2", "a3", "s1"], "Carregamento");
    expect(multi.shareParams.weekKey).toBe("todos:carregamento:sel:agua-branca+sem-cliente");
    expect(multi.shareParams.cliente).toBe("");
    expect(multi.shareParams.relatorioIds).toEqual(["a1", "a2", "a3", "s1"]);
    expect(multi.revokeParams).toEqual({
      weekKey: "todos:carregamento:sel:agua-branca+sem-cliente",
      tipoControle: "Carregamento",
      cliente: "",
    });
    expect(multi.messages("u", 4).whatsapp).toContain("*Todos:* Todos os registros");
  });

  it("keeps the client-based key when whole clients are selected, whatever the id order", () => {
    const group = buildAllGroup(dias, "Carregamento");
    const share = buildAllShare(group, ["s1", "a3", "a2", "a1"], "Carregamento");
    expect(share.shareParams.weekKey).toBe("todos:carregamento:sel:agua-branca+sem-cliente");
    expect(share.shareParams.relatorioIds).toEqual(["a1", "a2", "a3", "s1"]);
  });

  it("builds a report-level package when only some reports of a client are selected", () => {
    const group = buildAllGroup(dias, "Carregamento");
    const share = buildAllShare(group, ["a2", "s1"], "Carregamento");
    expect(share.shareParams).toEqual({
      weekKey: `todos:carregamento:ids:2-${hashIds(["a2", "s1"])}`,
      inicio: "2026-12-01",
      fim: "2026-12-09",
      tipoControle: "Carregamento",
      cliente: "",
      relatorioIds: ["a2", "s1"],
    });
    expect(share.revokeParams).toEqual({
      weekKey: share.shareParams.weekKey,
      tipoControle: "Carregamento",
      cliente: "",
    });
    const { texto, whatsapp } = share.messages("https://p/x", 2);
    expect(texto).toContain("Carregamento — 2 carregamentos selecionados — Bio Safe Pest");
    expect(texto).toContain("Clientes: Água Branca, Sem cliente");
    expect(texto).toContain("Total: 2 carregamentos");
    expect(whatsapp).toContain("*Clientes:* Água Branca, Sem cliente");
    expect(buildAllShare(group, ["a1"], "Carregamento").messages("u", 1).texto)
      .toContain("Carregamento — 1 carregamento selecionado — Bio Safe Pest");
  });

  it("derives a stable, selection-specific key", () => {
    const group = buildAllGroup(dias, "Carregamento");
    const a = buildAllShare(group, ["a1", "s1"], "Carregamento").shareParams.weekKey;
    const b = buildAllShare(group, ["s1", "a1"], "Carregamento").shareParams.weekKey;
    const c = buildAllShare(group, ["a1", "z1"], "Carregamento").shareParams.weekKey;
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(hashIds(["x", "x", "y"])).toBe(hashIds(["y", "x"]));
  });

  it("reports an empty selection and lists ids / prunes stale ones", () => {
    const group = buildAllGroup(dias, "Carregamento");
    expect(buildAllShare(group, [], "Carregamento").relatorioIds).toEqual([]);
    expect(reportIdsOf(group.clientes)).toEqual(["a1", "a2", "a3", "s1", "z1"]);
    expect(pruneReportSelection(["a1", "zzz", "a1", "z1"], group.clientes)).toEqual(["a1", "z1"]);
  });
});
