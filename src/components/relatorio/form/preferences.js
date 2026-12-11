const STORAGE_PREFIX = "fumigadoc.relatorio.preferencias";
const CONTEXT_FIELDS = ["realizadoPor", "unidadeCliente", "areaSetor"];

/** Per-user key (`fumigadoc.relatorio.preferencias.<userId>`). */
const storageKey = (userId) => `${STORAGE_PREFIX}.${userId || "anon"}`;

/**
 * @param {string} userId
 * @returns {{ empresa: string, tipoControle: string, contextos: Record<string, Record<string, string>> }}
 */
export function readPreferences(userId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) || "null");
    return {
      empresa: typeof parsed?.empresa === "string" ? parsed.empresa : "",
      tipoControle: typeof parsed?.tipoControle === "string" ? parsed.tipoControle : "",
      contextos: parsed?.contextos && typeof parsed.contextos === "object" ? parsed.contextos : {},
    };
  } catch {
    return { empresa: "", tipoControle: "", contextos: {} };
  }
}

function write(userId, next) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(next));
  } catch {
    /* quota / private mode */
  }
}

export const contextKey = (empresa, tipoControle) => `${empresa}|${tipoControle}`;

/** Remembers the last empresa/controle chosen in the create form. */
export function savePreferences(userId, patch) {
  write(userId, { ...readPreferences(userId), ...patch });
}

/** Remembers técnico/unidade/área for an empresa + controle pair (after a successful create). */
export function rememberContext(userId, values) {
  if (!values.empresa || !values.tipoControle) return;
  const prefs = readPreferences(userId);
  const saved = Object.fromEntries(CONTEXT_FIELDS.map((id) => [id, values[id] || ""]).filter(([, value]) => value));
  write(userId, {
    ...prefs,
    empresa: values.empresa,
    tipoControle: values.tipoControle,
    contextos: { ...prefs.contextos, [contextKey(values.empresa, values.tipoControle)]: saved },
  });
}

/**
 * Remembered técnico/unidade/área for the pair, keeping only values that are
 * still valid options and only for fields that are currently empty.
 * @param {string} userId
 * @param {Record<string, any>} values
 * @param {{ realizadoPor: string[], unidadeCliente: string[], areaSetor: string[] }} options
 */
export function contextDefaults(userId, values, options) {
  const saved = readPreferences(userId).contextos[contextKey(values.empresa, values.tipoControle)] || {};
  const patch = {};
  for (const id of CONTEXT_FIELDS) {
    const value = saved[id];
    if (value && !values[id] && options[id]?.includes(value)) patch[id] = value;
  }
  return patch;
}
