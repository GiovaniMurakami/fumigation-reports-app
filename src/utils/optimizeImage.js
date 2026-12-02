const MAX_EDGE = 1920;
const WEBP_QUALITY = 0.82;

export function calcularDimensoes(width, height, maxEdge = MAX_EDGE) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w <= 0 || h <= 0) return { width: 0, height: 0, scale: 1 };
  const maior = Math.max(w, h);
  if (maior <= maxEdge) return { width: w, height: h, scale: 1 };
  const scale = maxEdge / maior;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    scale,
  };
}

export function nomeWebp(nomeOriginal) {
  const base = String(nomeOriginal || "foto").replace(/\.[^.]+$/, "").trim() || "foto";
  return `${base}.webp`;
}

function carregarImagem(file) {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler a imagem."));
    };
    image.src = url;
  });
}

function canvasParaBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Redimensiona (lado maior até 1920px) e converte para WebP.
 * Se o navegador não suportar WebP, devolve o arquivo original.
 */
export async function otimizarImagemParaWebp(file, opcoes = {}) {
  if (!file || !String(file.type || "").startsWith("image/")) return file;

  const maxEdge = opcoes.maxEdge ?? MAX_EDGE;
  const quality = opcoes.quality ?? WEBP_QUALITY;

  try {
    const source = await carregarImagem(file);
    const { width, height } = calcularDimensoes(source.width, source.height, maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return file;
    ctx.drawImage(source, 0, 0, width, height);
    if (typeof source.close === "function") source.close();

    const blob = await canvasParaBlob(canvas, "image/webp", quality);
    if (!blob || blob.size === 0) return file;

    // Se o WebP ficou maior que o original e já era pequeno, mantém original.
    if (blob.size >= file.size && file.size <= 400 * 1024) return file;

    return new File([blob], nomeWebp(file.name), {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}
