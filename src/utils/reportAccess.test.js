import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CHAVE_AERACAO,
  CHAVE_DATA_AERACAO,
  filtrarPastasPorTipos,
  montarDadosAeracao,
  relatorioEstaAerado,
  usuarioPodeVerTipo,
} from "./reportAccess.js";

describe("usuarioPodeVerTipo", () => {
  it("vazio permite todos", () => {
    assert.equal(usuarioPodeVerTipo([], "Fumigação"), true);
    assert.equal(usuarioPodeVerTipo(undefined, "Serviços Gerais"), true);
  });

  it("lista restringe", () => {
    assert.equal(usuarioPodeVerTipo(["Fumigação"], "Fumigação"), true);
    assert.equal(usuarioPodeVerTipo(["Fumigação"], "Carregamento"), false);
  });
});

describe("filtrarPastasPorTipos", () => {
  const pastas = [
    { tipoControle: "Fumigação", total: 2 },
    { tipoControle: "Carregamento", total: 1 },
  ];

  it("vazio retorna todas", () => {
    assert.deepEqual(filtrarPastasPorTipos(pastas, []), pastas);
  });

  it("filtra pelas liberadas", () => {
    assert.deepEqual(filtrarPastasPorTipos(pastas, ["Fumigação"]), [
      { tipoControle: "Fumigação", total: 2 },
    ]);
  });
});

describe("aeracao helpers", () => {
  it("detecta e monta aeração", () => {
    assert.equal(relatorioEstaAerado({}), false);
    const data = new Date("2026-06-10T12:00:00.000Z");
    const dados = montarDadosAeracao({ Dosagem: "1" }, data);
    assert.equal(dados.Dosagem, "1");
    assert.equal(dados[CHAVE_AERACAO], "Sim");
    assert.equal(dados[CHAVE_DATA_AERACAO], "2026-06-10T12:00:00.000Z");
    assert.equal(relatorioEstaAerado(dados), true);
  });

  it("aceita string ISO e rejeita inválida", () => {
    const dados = montarDadosAeracao({}, "2026-07-01T08:15:00.000Z");
    assert.equal(dados[CHAVE_DATA_AERACAO], "2026-07-01T08:15:00.000Z");
    assert.throws(() => montarDadosAeracao({}, "xyz"), /data válida/i);
  });
});
