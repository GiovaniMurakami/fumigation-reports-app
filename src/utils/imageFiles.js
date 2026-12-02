import { ehArquivoZip, extrairImagensDoZip } from "./zipImages.js";

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,.zip,application/zip";
export const IMAGE_ACCEPT_SET = new Set(["image/jpeg", "image/png", "image/webp"]);
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export function filtrarArquivosImagem(fileList) {
  return Array.from(fileList || []).filter((file) => {
    if (!IMAGE_ACCEPT_SET.has(file.type)) return false;
    if (file.size > IMAGE_MAX_BYTES) return false;
    return true;
  });
}

/**
 * Aceita imagens soltas e ZIPs; de ZIPs extrai só JPG/PNG/WebP.
 */
export async function coletarImagensDeEntrada(fileList) {
  const entradas = Array.from(fileList || []);
  const imagens = [];

  for (const file of entradas) {
    if (ehArquivoZip(file)) {
      const doZip = await extrairImagensDoZip(file);
      imagens.push(...doZip);
      continue;
    }
    if (IMAGE_ACCEPT_SET.has(file.type) && file.size <= IMAGE_MAX_BYTES) {
      imagens.push(file);
    }
  }

  return imagens;
}
