import { describe, expect, it } from "vitest";
import { changeEmpresa, changeTipoControle, createInitialValues } from "./formState";
import { fromReport, reportLotes, reportLotesQuantidades } from "./fromReport";
import { filledValues } from "./test/fixtures";
import { toCreatePayload } from "./toCreatePayload";
import { isPatchEmpty, toPatchPayload } from "./toPatchPayload";
import { TIPOS_CONTROLE } from "./tiposControle";

const now = new Date("2026-03-15T12:00:00.000Z");
const foto = { url: "https://cdn/a.webp", chave: "a.webp", nome: "a.webp", contentType: "image/webp" };

/** What the API returns after creating `payload` (numeroOs appended to lotes). */
function serverReport(payload) {
  const report = JSON.parse(JSON.stringify({ ...payload, id: "r1", numeroOs: "OS-77", fotos: [foto] }));
  if (Array.isArray(report.lotes)) report.lotes = [...report.lotes, "OS-77"];
  return report;
}

describe.each(TIPOS_CONTROLE)("round trip — %s", (tipo) => {
  const payload = toCreatePayload(filledValues(tipo), { now });
  const report = serverReport(payload);

  it("fromReport -> toCreatePayload reproduces the stored data", () => {
    const again = toCreatePayload(fromReport(report), { fotos: [foto], now });
    expect(again.dados).toEqual(report.dados);
    expect(again.dataTratamento).toBe(report.dataTratamento);
    expect(again.lotes).toEqual(payload.lotes);
  });

  it("an untouched edit only re-sends the photos", () => {
    const body = toPatchPayload(fromReport(report), report);
    expect(body).toEqual({ fotos: [foto] });
    expect(isPatchEmpty(body, report)).toBe(true);
  });
});

describe("fromReport", () => {
  it("converts ISO dates with Z or offset to local input values", () => {
    const values = fromReport({
      tipoControle: "Fumigação",
      dataTratamento: "2026-03-12T17:05:00.000Z",
      dataInicio: "2026-03-10T07:00:00-03:00",
      dataFim: "2026-03-13T10:00:00+00:00",
    });
    expect(values.dataTratamento).toBe("2026-03-12T14:05");
    expect(values.dataInicio).toBe("2026-03-10T07:00");
    expect(values.dataFim).toBe("2026-03-13T07:00");
  });

  it("keeps naive local dates untouched", () => {
    expect(fromReport({ tipoControle: "Fumigação", dataInicio: "2026-03-10T07:00:00" }).dataInicio).toBe("2026-03-10T07:00");
  });

  it("splits legacy multi-product strings and keeps arrays", () => {
    const asString = fromReport({ tipoControle: "Pulverização Manual", dados: { Produtos: "A | B" } });
    const asArray = fromReport({ tipoControle: "Pulverização Manual", dados: { Produtos: ["A", "B"] } });
    const field = Object.keys(asString).find((key) => key.startsWith("produtos-"));
    expect(asString[field]).toEqual(["A", "B"]);
    expect(asArray[field]).toEqual(["A", "B"]);
  });

  it("strips the index key from repeatable items", () => {
    const values = fromReport({ tipoControle: "Isca roedores - Ratol / GS", dados: { "Isca roedores": [{ Ponto: 4, Status: "CO" }] } });
    expect(values.iscasRoedores).toEqual([{ Status: "CO" }]);
  });

  it("reads legacy lot shapes", () => {
    expect(reportLotes({ lotes: "LT-1, LT-2\nLT-3", numeroOs: "X" })).toEqual(["LT-1", "LT-2", "LT-3"]);
    expect(reportLotes({ lotes: ["LT-1", "OS-9"], numeroOs: "OS-9" })).toEqual(["LT-1"]);
    expect(reportLotes({ dados: { Lotes: ["LT-5"] } })).toEqual(["LT-5"]);
    expect(reportLotesQuantidades({ dados: { "Lotes / quantidades": [{ lote: "LT-1", quantidade: 30 }] } })).toEqual([
      { lote: "LT-1", quantidade: "30" },
    ]);
  });

  it("falls back to dados mirrors for Carregamento fields and normalizes aliases", () => {
    const values = fromReport({ tipoControle: "Carregamento", dados: { Cliente: "Coop", Produto: "Soja", "Placa do veículo": "ABC1234" } });
    expect(values).toMatchObject({ cliente: "Coop", produto: "Soja", placaVeiculo: "ABC1234" });
  });
});

describe("toPatchPayload", () => {
  const original = {
    id: "r1",
    tipoControle: "Pulverização Manual",
    empresa: "Agro Sul",
    unidadeCliente: "Unidade Norte",
    dataTratamento: "2026-03-12T17:05:00.000Z",
    fotos: [foto],
    dados: { Data: "2026-03-12T14:05", Produtos: ["A", "B"], "Campo antigo": { x: 1 }, "Volume utilizado - ML": "500" },
  };
  const productId = (values) => Object.keys(values).find((key) => key.startsWith("produtos-"));
  const volumeId = (values) => Object.keys(values).find((key) => key.startsWith("volume-utilizado"));

  it("never stringifies arrays and keeps unknown keys", () => {
    const values = fromReport(original);
    values[volumeId(values)] = "750";
    const body = toPatchPayload(values, original);
    expect(body.dados).toEqual({ ...original.dados, "Volume utilizado - ML": "750" });
    expect(Array.isArray(body.dados.Produtos)).toBe(true);
    expect(body).not.toHaveProperty("empresa");
  });

  it("writes multi-select changes in the original shape", () => {
    const values = fromReport(original);
    values[productId(values)] = ["C"];
    expect(toPatchPayload(values, original).dados.Produtos).toEqual(["C"]);

    const legacy = { ...original, dados: { ...original.dados, Produtos: "A | B" } };
    const legacyValues = fromReport(legacy);
    legacyValues[productId(legacyValues)] = ["A", "C"];
    expect(toPatchPayload(legacyValues, legacy).dados.Produtos).toBe("A | C");
  });

  it("deletes a dados key the user cleared", () => {
    const values = fromReport(original);
    values[volumeId(values)] = "";
    expect(toPatchPayload(values, original).dados).not.toHaveProperty("Volume utilizado - ML");
  });

  it("keeps absent optional fields absent", () => {
    const values = fromReport(original);
    values.unidadeCliente = "Unidade Sul";
    const body = toPatchPayload(values, original);
    expect(body).toEqual({ unidadeCliente: "Unidade Sul", fotos: [foto] });
    expect(body).not.toHaveProperty("areaSetor");
  });

  it("sends changed dates as ISO and updates the Data mirror", () => {
    const values = fromReport(original);
    values.dataTratamento = "2026-03-12T15:00";
    const body = toPatchPayload(values, original);
    expect(body.dataTratamento).toBe("2026-03-12T18:00:00.000Z");
    expect(body.dados.Data).toBe("2026-03-12T15:00");
  });

  it("handles Fumigação dates with offsets and clearing", () => {
    const fumigacao = { tipoControle: "Fumigação", dataInicio: "2026-03-10T07:00:00-03:00", dataFim: "2026-03-13T10:00:00.000Z", fotos: [], lotes: ["LT-1"], dados: {} };
    const values = fromReport(fumigacao);
    expect(toPatchPayload(values, fumigacao)).toEqual({ fotos: [] });
    values.dataFim = "";
    values.dataInicio = "2026-03-10T08:00";
    expect(toPatchPayload(values, fumigacao)).toEqual({ dataInicio: "2026-03-10T11:00:00.000Z", dataFim: null, fotos: [] });
  });

  it("updates mirrors only when they exist in the original dados", () => {
    const carregamento = {
      tipoControle: "Carregamento",
      lotesQuantidades: [{ lote: "LT-1", quantidade: "10" }],
      lotes: ["LT-1"],
      placaVeiculo: "ABC1234",
      fotos: [],
      dados: { "Lotes / quantidades": [{ lote: "LT-1", quantidade: "10" }], Lotes: ["LT-1"] },
    };
    const values = fromReport(carregamento);
    values.lotesQuantidades = [...values.lotesQuantidades, { lote: "LT-2", quantidade: "5" }];
    values.placaVeiculo = "abc1d23";
    const body = toPatchPayload(values, carregamento);
    expect(body.lotesQuantidades).toEqual([{ lote: "LT-1", quantidade: "10" }, { lote: "LT-2", quantidade: "5" }]);
    expect(body.placaVeiculo).toBe("ABC1D23");
    expect(body.dados.Lotes).toEqual(["LT-1", "LT-2"]);
    expect(body.dados).not.toHaveProperty("Placa do veículo");
  });

  it("always sends photos, appending new uploads", () => {
    const novo = { ...foto, chave: "b.webp" };
    expect(toPatchPayload(fromReport(original), original, { novasFotos: [novo] }).fotos).toEqual([foto, novo]);
    const values = { ...fromReport(original), fotos: [] };
    expect(toPatchPayload(values, original).fotos).toEqual([]);
  });
});

describe("formState", () => {
  it("resets activity values when the control type changes", () => {
    const values = filledValues("Pulverização Manual");
    const next = changeTipoControle(values, "Carregamento");
    expect(next.empresa).toBe("Agro Sul");
    expect(next.dataTratamento).toBe("2026-03-12T14:05");
    expect(next.lotesQuantidades).toEqual([{ lote: "", quantidade: "" }]);
    expect(Object.keys(next).some((key) => key.startsWith("produtos-"))).toBe(false);
  });

  it("clears company-dependent fields when the company changes", () => {
    const values = { ...createInitialValues({ empresa: "A" }), unidadeCliente: "U", areaSetor: "S", assinaturaIds: ["1"] };
    expect(changeEmpresa(values, "B")).toMatchObject({ empresa: "B", unidadeCliente: "", areaSetor: "", assinaturaIds: [] });
  });
});
