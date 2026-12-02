import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coletarImagensDeEntrada, filtrarArquivosImagem } from "./imageFiles.js";

const fakeFile = (type, size = 1024, name = "x") => ({ type, size, name });

describe("filtrarArquivosImagem", () => {
  it("aceita jpeg/png/webp dentro do limite", () => {
    assert.equal(
      filtrarArquivosImagem([
        fakeFile("image/jpeg"),
        fakeFile("image/png"),
        fakeFile("image/webp"),
      ]).length,
      3,
    );
  });

  it("rejeita tipo inválido e arquivo grande", () => {
    assert.equal(
      filtrarArquivosImagem([
        fakeFile("image/gif"),
        fakeFile("image/jpeg", 11 * 1024 * 1024),
        fakeFile("application/pdf"),
      ]).length,
      0,
    );
  });
});

describe("coletarImagensDeEntrada", () => {
  it("mantém imagens soltas e ignora não-imagem sem zip", async () => {
    const imagens = await coletarImagensDeEntrada([
      fakeFile("image/jpeg", 1000, "a.jpg"),
      fakeFile("application/pdf", 1000, "doc.pdf"),
    ]);
    assert.equal(imagens.length, 1);
    assert.equal(imagens[0].name, "a.jpg");
  });
});
