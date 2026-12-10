import { getActivityFields, getIdentificacaoFields } from "./fieldDefinitions";
import { fromReport } from "./fromReport";
import {
  buildRepeatable,
  cleanLotes,
  cleanLotesQuantidades,
  deepEqual,
  localInputToIso,
  MULTI_SEPARATOR,
  trimString,
} from "./serialize";
import { normalizeTipoControle } from "./tiposControle";

/** Canonical (serialized) form of a field value, used both for diffing and writing. */
function canonical(field, value) {
  if (field.id === "lotes") return cleanLotes(value);
  if (field.id === "lotesQuantidades") return cleanLotesQuantidades(value);
  switch (field.type) {
    case "multiselect":
      return (Array.isArray(value) ? value : []).map(trimString).filter(Boolean);
    case "repeatable":
      return buildRepeatable(value, field.indexKey);
    case "plate":
      return trimString(value).toUpperCase();
    default:
      return trimString(value);
  }
}

const isEmptyCanonical = (value) => (Array.isArray(value) ? value.length === 0 : value === "");
const has = (object, key) => Boolean(object) && Object.prototype.hasOwnProperty.call(object, key);

/**
 * Form values + original report -> PATCH /relatorios/:id body.
 *
 * Only fields whose value differs from `fromReport(original)` are sent, so
 * untouched fields keep their exact stored shape (arrays stay arrays, legacy
 * strings stay strings, absent optional fields stay absent). `dados` is sent
 * as a full merged copy (the API replaces it) preserving unknown keys, and only
 * when something in it changed. Dates are converted from local input values to
 * ISO; cleared `dataInicio`/`dataFim` are sent as null. `fotos` is always sent
 * because the API resets photos to [] when the field is omitted.
 *
 * @param {Record<string, any>} values - form values (start from `fromReport(original)`)
 * @param {object} original - report as returned by the API
 * @param {{ novasFotos?: object[] }} [options] - freshly uploaded photos, appended after `values.fotos`
 * @returns {object} request body
 */
export function toPatchPayload(values, original, { novasFotos = [] } = {}) {
  const baseline = fromReport(original);
  const tipo = normalizeTipoControle(values.tipoControle || original?.tipoControle);
  const originalDados = original?.dados && typeof original.dados === "object" ? original.dados : {};
  const dados = { ...originalDados };
  const body = {};
  const mirror = (key, value) => {
    if (has(originalDados, key)) dados[key] = value;
  };

  const fields = [...getIdentificacaoFields(tipo), ...getActivityFields(tipo)];
  for (const field of fields) {
    const next = canonical(field, values[field.id]);
    const previous = canonical(field, baseline[field.id]);
    if (deepEqual(next, previous)) continue;

    if (field.scope === "dados") {
      if (isEmptyCanonical(next)) delete dados[field.key];
      else if (field.type === "multiselect") dados[field.key] = Array.isArray(originalDados[field.key]) ? next : next.join(MULTI_SEPARATOR);
      else dados[field.key] = next;
      continue;
    }

    switch (field.id) {
      case "dataTratamento": {
        const iso = localInputToIso(next);
        if (!iso) break;
        body.dataTratamento = iso;
        mirror("Data", next);
        break;
      }
      case "dataInicio":
      case "dataFim":
        body[field.id] = next ? localInputToIso(next) ?? null : null;
        break;
      case "lotes":
        body.lotes = next;
        mirror("Lotes", next);
        break;
      case "lotesQuantidades":
        body.lotesQuantidades = next;
        mirror("Lotes / quantidades", next);
        mirror("Lotes", next.map((row) => row.lote).filter(Boolean));
        break;
      default:
        body[field.key] = next;
        for (const key of field.mirrors || []) mirror(key, next);
    }
  }

  if (!deepEqual(dados, originalDados)) body.dados = dados;
  const fotosAtuais = Array.isArray(values.fotos) ? values.fotos : Array.isArray(original?.fotos) ? original.fotos : [];
  body.fotos = [...fotosAtuais, ...novasFotos];
  return body;
}

/** True when the PATCH body would change nothing besides re-sending the same photos. */
export function isPatchEmpty(body, original) {
  const keys = Object.keys(body).filter((key) => key !== "fotos");
  return keys.length === 0 && deepEqual(body.fotos, Array.isArray(original?.fotos) ? original.fotos : []);
}
