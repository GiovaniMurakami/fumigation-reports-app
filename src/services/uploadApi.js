import { otimizarImagemParaWebp } from "../utils/optimizeImage";
import { ApiError, jsonBody, request } from "./httpClient";

export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Optimizes an image to WebP, requests a signed URL and PUTs the file to S3.
 * The URL is signed for `tamanho` (Content-Length), so the PUT body must be
 * exactly the Blob measured here.
 * @param {File} file
 * @returns {Promise<{ url: string, chave: string, nome: string, contentType: string }>}
 * @throws {ApiError}
 */
export async function upload(file) {
  const otimizado = await otimizarImagemParaWebp(file);
  if (otimizado.size > UPLOAD_MAX_BYTES) throw new ApiError(`${file.name} tem mais de 10 MB.`, { status: 413 });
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
