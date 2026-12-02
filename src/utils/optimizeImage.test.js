import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calcularDimensoes, nomeWebp } from "./optimizeImage.js";

describe("calcularDimensoes", () => {
  it("mantém tamanho abaixo do limite", () => {
    assert.deepEqual(calcularDimensoes(1200, 800, 1920), {
      width: 1200,
      height: 800,
      scale: 1,
    });
  });

  it("reduz o lado maior para o limite", () => {
    const result = calcularDimensoes(4000, 3000, 1920);
    assert.equal(result.width, 1920);
    assert.equal(result.height, 1440);
    assert.ok(result.scale < 1);
  });
});

describe("nomeWebp", () => {
  it("troca a extensão para webp", () => {
    assert.equal(nomeWebp("foto.JPG"), "foto.webp");
    assert.equal(nomeWebp("evidencia.png"), "evidencia.webp");
    assert.equal(nomeWebp(""), "foto.webp");
  });
});
