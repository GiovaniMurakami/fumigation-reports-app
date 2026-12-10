import { describe, expect, it } from "vitest";
import { minimalValues } from "./test/fixtures";
import { createInitialValues } from "./formState";
import { getReportWarnings, isNumeric, isReportValid, isValidPlate, MESSAGES, validateReport } from "./validateReport";

describe("validateReport", () => {
  it("requires empresa and controle", () => {
    expect(validateReport(createInitialValues())).toEqual({ empresa: MESSAGES.empresa, tipoControle: MESSAGES.tipoControle });
  });

  it("accepts the minimal form for every type", () => {
    expect(isReportValid(minimalValues("Carregamento"))).toBe(true);
    expect(isReportValid(minimalValues("Fumigação"))).toBe(true);
  });

  it("requires at least one complete lot row in Carregamento", () => {
    const values = createInitialValues({ empresa: "A", tipoControle: "Carregamento" });
    expect(validateReport(values)).toEqual({ lotesQuantidades: MESSAGES.lotesVazio });
  });

  it("flags partial lot rows on the missing cell", () => {
    const values = { ...minimalValues("Carregamento"), lotesQuantidades: [{ lote: "LT-1", quantidade: "" }, { lote: "", quantidade: "5" }] };
    expect(validateReport(values)).toEqual({
      lotesQuantidades: MESSAGES.lotesParciais,
      "lotesQuantidades-0-quantidade": MESSAGES.loteSemQuantidade,
      "lotesQuantidades-1-lote": MESSAGES.quantidadeSemLote,
    });
  });

  it("rejects dataFim before dataInicio", () => {
    const values = { ...minimalValues("Fumigação"), dataInicio: "2026-03-10T08:00", dataFim: "2026-03-09T08:00" };
    expect(validateReport(values)).toEqual({ dataFim: MESSAGES.dataFimAntes });
  });

  it("validates numbers, including inside repeatables", () => {
    const values = { ...minimalValues("Retirada de ninhos"), ninhos: [{ "Quantidade Ovos": "abc" }] };
    expect(validateReport(values)).toEqual({ "ninhos-0-ovos": MESSAGES.numero });
    const pombos = { ...minimalValues("Captura de pombos"), quantidadeCapturado: "doze" };
    expect(validateReport(pombos)).toEqual({ quantidadeCapturado: MESSAGES.numero });
  });

  it("rejects unknown control types", () => {
    expect(validateReport({ empresa: "A", tipoControle: "Outro" })).toEqual({ tipoControle: MESSAGES.tipoInvalido });
  });
});

describe("helpers", () => {
  it("isNumeric", () => {
    for (const ok of ["", "12", "12,5", "12.5", "1.200", "1.200,50"]) expect(isNumeric(ok)).toBe(true);
    for (const bad of ["abc", "12a", "1,2,3"]) expect(isNumeric(bad)).toBe(false);
  });

  it("isValidPlate and warnings", () => {
    for (const ok of ["", "ABC1234", "abc1d23", "ABC-1234"]) expect(isValidPlate(ok)).toBe(true);
    expect(isValidPlate("AB123")).toBe(false);
    expect(getReportWarnings({ ...minimalValues("Fumigação"), placaVeiculo: "XX" })).toEqual({ placaVeiculo: MESSAGES.placa });
    expect(getReportWarnings({ ...minimalValues("Pulverização Manual") })).toEqual({});
  });
});
