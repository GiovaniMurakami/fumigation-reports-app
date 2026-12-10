const fileKeys = new WeakMap();
let seq = 0;

/** Stable key for a File object (same object -> same key for its lifetime). */
export function fileKey(file) {
  if (!fileKeys.has(file)) fileKeys.set(file, `arquivo-${++seq}`);
  return fileKeys.get(file);
}

/** Stable key for a stored photo descriptor (`{ url, chave, nome }`). */
export const photoKey = (foto, index) => foto?.chave || foto?.url || `foto-${index}`;
