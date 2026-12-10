import { otimizarImagemParaWebp } from "../utils/optimizeImage";
import { ApiError, jsonBody, request } from "./httpClient";

/**
 * Optimizes an image to WebP, requests a signed URL and PUTs the file to S3.
 * @param {File} file
 * @returns {Promise<{ url: string, chave: string, nome: string, contentType: string }>}
 * @throws {ApiError}
 */
export async function upload(file) {
  const otimizado = await otimizarImagemParaWebp(file);
  const signed = await request("/uploads/url", jsonBody("POST", {
    nome: otimizado.name,
    contentType: otimizado.type,
    tamanho: otimizado.size,
  }));
  const resposta = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": otimizado.type },
    body: otimizado,
  });
  if (!resposta.ok) throw new ApiError(`Falha ao enviar ${file.name}.`, { status: resposta.status });
  return {
    url: signed.url,
    chave: signed.chave,
    nome: otimizado.name,
    contentType: otimizado.type,
  };
}
