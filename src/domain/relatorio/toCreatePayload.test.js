import { describe, expect, it } from "vitest";
import { formCatalog } from "../../formTemplates";
import { filledValues, minimalValues } from "./test/fixtures";
import { legacyCreatePayload, toLegacyState } from "./test/legacyCreatePayload";
import { toCreatePayload } from "./toCreatePayload";
import { TIPOS_CONTROLE } from "./tiposControle";

const now = new Date("2026-03-15T12:00:00.000Z");
const fotos = [{ url: "https://cdn/x.webp", chave: "x.webp", nome: "x.webp", contentType: "image/webp" }];

describe("TIPOS_CONTROLE", () => {
  it("matches the catalog control options", () => {
    expect([...TIPOS_CONTROLE].sort()).toEqual([...formCatalog.controlOptions].sort());
  });
});

describe.each(TIPOS_CONTROLE)("toCreatePayload — %s", (tipo) => {
  it("matches the legacy builder byte-for-byte (filled form)", () => {
    const values = filledValues(tipo);
    const legacy = legacyCreatePayload(toLegacyState(values), { fotos, now });
    expect(JSON.stringify(toCreatePayload(values, { fotos, now }))).toBe(JSON.stringify(legacy));
  });

  it("matches the legacy builder byte-for-byte (minimal form)", () => {
    const values = minimalValues(tipo);
    const legacy = legacyCreatePayload(toLegacyState(values), { fotos: [], now });
    expect(JSON.stringify(toCreatePayload(values, { now }))).toBe(JSON.stringify(legacy));
  });

  it("snapshot", () => {
    expect(toCreatePayload(filledValues(tipo), { fotos, now })).toMatchSnapshot();
  });
});

describe("toCreatePayload details", () => {
  it("falls back to now when dataTratamento is empty", () => {
    const payload = toCreatePayload(minimalValues("Pulverização Manual"), { now });
    expect(payload.dataTratamento).toBe(now.toISOString());
    expect(payload.dados).not.toHaveProperty("Data");
  });

  it("converts local dates in America/Sao_Paulo to UTC ISO", () => {
    const values = filledValues("Fumigação");
    const payload = toCreatePayload(values, { now });
    expect(payload.dataTratamento).toBe("2026-03-12T17:05:00.000Z");
    expect(payload.dataInicio).toBe("2026-03-10T10:00:00.000Z");
    expect(payload.dados.Data).toBe("2026-03-12T14:05");
  });

  it("drops empty repeatable items and numbers the rest", () => {
    const payload = toCreatePayload(filledValues("Retirada de ninhos"), { now });
    expect(payload.dados["Captura de ninhos"]).toHaveLength(1);
    expect(payload.dados["Captura de ninhos"][0].Item).toBe(1);
  });

  it("trims Carregamento lots and drops blank rows", () => {
    const payload = toCreatePayload(filledValues("Carregamento"), { now });
    expect(payload.lotes).toEqual(["LT-9"]);
    expect(payload.lotesQuantidades).toEqual([{ lote: "LT-9", quantidade: "24.000 kg" }]);
    expect(payload.unidadeCliente).toBeUndefined();
  });
});
