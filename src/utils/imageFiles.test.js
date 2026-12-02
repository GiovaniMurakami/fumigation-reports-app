import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filtrarArquivosImagem } from "./imageFiles.js";

const fakeFile = (type, size = 1024) => ({ type, size, name: "x" });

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
