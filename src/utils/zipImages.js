import { unzip } from "fflate";

const ZIP_TYPES = new Set([
  "application/zip",
  "application/x-zip-compressed",
  "application/x-zip",
  "multipart/x-zip",
]);

const IMAGE_ACCEPT_SET = new Set(["image/jpeg", "image/png", "image/webp"]);
const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

const EXT_MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function ehArquivoZip(file) {
  if (!file) return false;
  if (ZIP_TYPES.has(file.type)) return true;
  return /\.zip$/i.test(file.name || "");
}

export function mimeDeNomeArquivo(nome) {
  const ext = String(nome || "").split(".").pop()?.toLowerCase() || "";
  return EXT_MIME[ext] || "";
}

export function ehEntradaImagemZip(caminho) {
  const nome = String(caminho || "").replace(/\\/g, "/");
  if (!nome || nome.endsWith("/")) return false;
  const base = nome.split("/").pop() || "";
  if (!base || base.startsWith(".")) return false;
  if (nome.includes("__MACOSX/")) return false;
  return Boolean(mimeDeNomeArquivo(base));
}

function unzipAsync(bytes) {
  return new Promise((resolve, reject) => {
    unzip(bytes, (error, files) => {
      if (error) reject(error);
      else resolve(files || {});
    });
  });
}

/**
 * Extrai apenas JPG/PNG/WebP de um ZIP (ignora pastas, lixo do macOS e outros tipos).
 */
export async function extrairImagensDoZip(file) {
  if (!file || !ehArquivoZip(file)) return [];

  const buffer = new Uint8Array(await file.arrayBuffer());
  const entradas = await unzipAsync(buffer);
  const imagens = [];

  for (const [caminho, dados] of Object.entries(entradas)) {
    if (!ehEntradaImagemZip(caminho)) continue;
    const nome = caminho.replace(/\\/g, "/").split("/").pop();
    const type = mimeDeNomeArquivo(nome);
    if (!IMAGE_ACCEPT_SET.has(type)) continue;
    if (!dados?.length || dados.length > IMAGE_MAX_BYTES) continue;

    imagens.push(
      new File([dados], nome, {
        type,
        lastModified: Date.now(),
      }),
    );
  }

  return imagens.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
