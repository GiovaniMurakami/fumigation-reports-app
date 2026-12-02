import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { zipSync } from "fflate";
import { ehArquivoZip, ehEntradaImagemZip, extrairImagensDoZip, mimeDeNomeArquivo } from "./zipImages.js";

describe("mimeDeNomeArquivo", () => {
  it("reconhece extensões de imagem", () => {
    assert.equal(mimeDeNomeArquivo("a.JPG"), "image/jpeg");
    assert.equal(mimeDeNomeArquivo("b.png"), "image/png");
    assert.equal(mimeDeNomeArquivo("c.webp"), "image/webp");
    assert.equal(mimeDeNomeArquivo("d.gif"), "");
  });
});

describe("ehEntradaImagemZip", () => {
  it("aceita imagens e ignora lixo", () => {
    assert.equal(ehEntradaImagemZip("fotos/1.jpg"), true);
    assert.equal(ehEntradaImagemZip("pasta/"), false);
    assert.equal(ehEntradaImagemZip("__MACOSX/._1.jpg"), false);
    assert.equal(ehEntradaImagemZip("doc.pdf"), false);
  });
});

describe("ehArquivoZip", () => {
  it("detecta zip por tipo ou extensão", () => {
    assert.equal(ehArquivoZip({ name: "a.zip", type: "" }), true);
    assert.equal(ehArquivoZip({ name: "a.bin", type: "application/zip" }), true);
    assert.equal(ehArquivoZip({ name: "a.jpg", type: "image/jpeg" }), false);
  });
});

describe("extrairImagensDoZip", () => {
  it("pega só imagens e ignora outros arquivos", async () => {
    const bytes = zipSync({
      "fotos/1.jpg": new Uint8Array([1, 2, 3, 4]),
      "fotos/nota.pdf": new Uint8Array([9, 9]),
      "__MACOSX/._1.jpg": new Uint8Array([1]),
    });
    const zip = new File([bytes], "evidencias.zip", { type: "application/zip" });
    const imagens = await extrairImagensDoZip(zip);
    assert.equal(imagens.length, 1);
    assert.equal(imagens[0].name, "1.jpg");
    assert.equal(imagens[0].type, "image/jpeg");
  });
});
