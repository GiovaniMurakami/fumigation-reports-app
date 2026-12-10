const STORAGE_KEY = "fumigadoc.relatorio.preferencias";
const CONTEXT_FIELDS = ["realizadoPor", "unidadeCliente", "areaSetor"];

/** @returns {{ empresa: string, tipoControle: string, contextos: Record<string, Record<string, string>> }} */
export function readPreferences() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return {
      empresa: typeof parsed?.empresa === "string" ? parsed.empresa : "",
      tipoControle: typeof parsed?.tipoControle === "string" ? parsed.tipoControle : "",
      contextos: parsed?.contextos && typeof parsed.contextos === "object" ? parsed.contextos : {},
    };
  } catch {
    return { empresa: "", tipoControle: "", contextos: {} };
  }
}

function write(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* quota / private mode */
  }
}

export const contextKey = (empresa, tipoControle) => `${empresa}|${tipoControle}`;

/** Remembers the last empresa/controle chosen in the create form. */
export function savePreferences(patch) {
  write({ ...readPreferences(), ...patch });
}

/** Remembers técnico/unidade/área for an empresa + controle pair (after a successful create). */
export function rememberContext(values) {
  if (!values.empresa || !values.tipoControle) return;
  const prefs = readPreferences();
  const saved = Object.fromEntries(CONTEXT_FIELDS.map((id) => [id, values[id] || ""]).filter(([, value]) => value));
  write({
    ...prefs,
    empresa: values.empresa,
    tipoControle: values.tipoControle,
    contextos: { ...prefs.contextos, [contextKey(values.empresa, values.tipoControle)]: saved },
  });
}

/**
 * Remembered técnico/unidade/área for the pair, keeping only values that are
 * still valid options and only for fields that are currently empty.
 * @param {Record<string, any>} values
 * @param {{ realizadoPor: string[], unidadeCliente: string[], areaSetor: string[] }} options
 */
export function contextDefaults(values, options) {
  const saved = readPreferences().contextos[contextKey(values.empresa, values.tipoControle)] || {};
  const patch = {};
  for (const id of CONTEXT_FIELDS) {
    const value = saved[id];
    if (value && !values[id] && options[id]?.includes(value)) patch[id] = value;
  }
  return patch;
}
