import { strFromU8, unzip } from "fflate";

function basename(nome) {
  const parts = String(nome || "").split(/[/\\]/);
  return parts[parts.length - 1] || "";
}

function unzipAsync(bytes, filter) {
  return new Promise((resolve, reject) => {
    unzip(bytes, { filter }, (erro, data) => {
      if (erro) reject(erro);
      else resolve(data || {});
    });
  });
}

/**
 * Lê o ZIP no browser: indexa anexos por basename e extrai `_chat.txt`.
 * O ArrayBuffer fica no client (modo temporário).
 */
export async function lerZipWhatsapp(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const porBasename = new Map();

  const data = await unzipAsync(bytes, (file) => {
    const base = basename(file.name);
    if (base) {
      const key = base.toLowerCase();
      if (!porBasename.has(key)) porBasename.set(key, file.name);
    }
    return /(^|\/)_chat\.txt$/i.test(file.name);
  });

  const chatEntry = Object.entries(data).find(([nome]) => /(^|\/)_chat\.txt$/i.test(nome));
  if (!chatEntry) throw new Error("O ZIP não contém _chat.txt.");

  return {
    bytes,
    chat: strFromU8(chatEntry[1]),
    porBasename,
    nomeArquivo: file.name,
  };
}

export async function extrairFotosDoZip(bytes, porBasename, anexos) {
  const desejados = new Set(
    (anexos || [])
      .map((nome) => porBasename.get(String(nome).toLowerCase()))
      .filter(Boolean),
  );
  if (!desejados.size) return new Map();

  const data = await unzipAsync(bytes, (file) => desejados.has(file.name));
  const urls = new Map();
  for (const [caminho, conteudo] of Object.entries(data)) {
    const base = basename(caminho);
    const mime = mimeDaFoto(base);
    const blob = new Blob([conteudo], { type: mime });
    urls.set(base, URL.createObjectURL(blob));
  }
  return urls;
}

function mimeDaFoto(nome) {
  const lower = String(nome).toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export function revogarUrls(urls) {
  for (const url of urls.values()) {
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }
  urls.clear();
}
