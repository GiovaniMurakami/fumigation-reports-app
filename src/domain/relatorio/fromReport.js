import { emptyValueFor } from "./formState";
import { getActivityFields, IDENTIFICACAO_FIELDS } from "./fieldDefinitions";
import { isoToLocalInput, MULTI_SEPARATOR, scalarToInput } from "./serialize";
import { normalizeTipoControle } from "./tiposControle";

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/** Report lots without the O.S. number the API appends. Accepts arrays or "a, b" / multi-line strings. */
export function reportLotes(report) {
  const raw = report?.lotes ?? report?.dados?.Lotes;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(/\n|,/)
      : [];
  return list
    .map((lote) => scalarToInput(lote).trim())
    .filter((lote) => lote && lote !== report?.numeroOs);
}

/** Carregamento rows from `lotesQuantidades`, falling back to `dados["Lotes / quantidades"]`. */
export function reportLotesQuantidades(report) {
  const raw = Array.isArray(report?.lotesQuantidades)
    ? report.lotesQuantidades
    : Array.isArray(report?.dados?.["Lotes / quantidades"])
      ? report.dados["Lotes / quantidades"]
      : [];
  return raw
    .filter(isPlainObject)
    .map((row) => ({ lote: scalarToInput(row.lote), quantidade: scalarToInput(row.quantidade) }));
}

function multiselectValue(raw) {
  if (Array.isArray(raw)) return raw.map(scalarToInput).filter(Boolean);
  if (typeof raw === "string" && raw.trim()) return raw.split(MULTI_SEPARATOR).map((item) => item.trim()).filter(Boolean);
  return [];
}

function repeatableValue(raw, field) {
  if (!Array.isArray(raw)) return emptyValueFor(field);
  const items = raw.filter(isPlainObject).map((item) => {
    const copy = { ...item };
    delete copy[field.indexKey];
    return Object.fromEntries(Object.entries(copy).map(([key, value]) => [key, scalarToInput(value)]));
  });
  return items.length ? items : emptyValueFor(field);
}

function dadosValue(field, dados) {
  const raw = dados?.[field.key];
  switch (field.type) {
    case "multiselect":
      return multiselectValue(raw);
    case "repeatable":
      return repeatableValue(raw, field);
    case "datetime":
      return isoToLocalInput(raw);
    default:
      return scalarToInput(raw);
  }
}

function topValue(field, report) {
  const raw = report?.[field.key];
  const mirrored = field.mirrors?.map((key) => report?.dados?.[key]).find((value) => value != null && value !== "");
  switch (field.id) {
    case "lotes": {
      const lotes = reportLotes(report);
      return lotes.length ? lotes : emptyValueFor(field);
    }
    case "lotesQuantidades": {
      const rows = reportLotesQuantidades(report);
      return rows.length ? rows : emptyValueFor(field);
    }
    case "dataTratamento":
    case "dataInicio":
    case "dataFim":
      return isoToLocalInput(raw);
    case "assinaturaIds":
      if (Array.isArray(raw)) return raw.map(String);
      return Array.isArray(report?.assinaturas) ? report.assinaturas.map((item) => item?.id).filter(Boolean) : [];
    case "tipoControle":
      return normalizeTipoControle(raw);
    default:
      return scalarToInput(raw ?? (typeof mirrored === "string" ? mirrored : ""));
  }
}

/**
 * Report JSON (GET /relatorios/:id) -> form values (same shape as `createInitialValues`).
 * Unknown `dados` keys are not represented here; `toPatchPayload` keeps them from the original.
 * Dates with Z/offset are converted to local "YYYY-MM-DDTHH:mm".
 * @param {object} report
 * @returns {Record<string, any>}
 */
export function fromReport(report) {
  const tipo = normalizeTipoControle(report?.tipoControle);
  const values = {};
  for (const field of IDENTIFICACAO_FIELDS) values[field.id] = topValue(field, report);
  for (const field of getActivityFields(tipo)) {
    values[field.id] = field.scope === "top" ? topValue(field, report) : dadosValue(field, report?.dados);
  }
  values.fotos = Array.isArray(report?.fotos) ? [...report.fotos] : [];
  return values;
}
