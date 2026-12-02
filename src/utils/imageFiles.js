export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const IMAGE_ACCEPT_SET = new Set(["image/jpeg", "image/png", "image/webp"]);
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

export function filtrarArquivosImagem(fileList) {
  return Array.from(fileList || []).filter((file) => {
    if (!IMAGE_ACCEPT_SET.has(file.type)) return false;
    if (file.size > IMAGE_MAX_BYTES) return false;
    return true;
  });
}
