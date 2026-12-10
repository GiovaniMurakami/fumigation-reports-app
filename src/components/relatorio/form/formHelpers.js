import {
  getActivityFields,
  getIdentificacaoFields,
  isCarregamento,
  lotRowFieldId,
  normalizeTipoControle,
  repeatableItemFieldId,
} from "../../../domain/relatorio";

export const SECTION_IDS = {
  base: "secao-empresa-controle",
  identificacao: "secao-identificacao",
  servico: "secao-servico",
  evidencias: "secao-evidencias",
};

/** Identification fields rendered as plain inputs in section 02 (empresa/controle/assinaturas live elsewhere). */
export const DETAIL_FIELD_IDS = ["unidadeCliente", "areaSetor", "realizadoPor", "dataTratamento"];

/** True for "", whitespace, null, and arrays/objects whose every value is blank. */
export function isBlank(value) {
  if (value == null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.every(isBlank);
  if (typeof value === "object") return Object.values(value).every(isBlank);
  return false;
}

/** Whether any activity ("Dados do serviço") field of the current control type has data. */
export function hasActivityData(values) {
  return getActivityFields(values?.tipoControle).some((field) => !isBlank(values?.[field.id]));
}

/** Content the user would lose by leaving a create form (prefilled identification does not count). */
export function hasUserContent(values) {
  return hasActivityData(values) || !isBlank(values?.assinaturaIds);
}

/**
 * Every field/cell id that can carry an error, in display order, with a human label.
 * @returns {Array<{ id: string, label: string }>}
 */
export function errorCatalog(values) {
  const tipo = values?.tipoControle;
  const entries = getIdentificacaoFields(tipo).map((field) => ({ id: field.id, label: field.label }));
  for (const field of getActivityFields(tipo)) {
    entries.push({ id: field.id, label: field.label });
    const rows = Array.isArray(values?.[field.id]) ? values[field.id] : [];
    if (field.type === "lotRows") {
      rows.forEach((_, index) => {
        field.columns.forEach((column) => {
          entries.push({ id: lotRowFieldId(field.id, index, column.key), label: `${column.label} ${index + 1}` });
        });
      });
    }
    if (field.type === "repeatable") {
      rows.forEach((_, index) => {
        field.itemFields.forEach((itemField) => {
          entries.push({
            id: repeatableItemFieldId(field.id, index, itemField.id),
            label: `${field.itemLabel} ${index + 1} · ${itemField.label}`,
          });
        });
      });
    }
  }
  return entries;
}

/** `{ id: message }` -> ordered `[{ id, message, label }]` following the form layout. */
export function orderErrors(errors, values) {
  const catalog = errorCatalog(values);
  const position = new Map(catalog.map((entry, index) => [entry.id, index]));
  const labels = new Map(catalog.map((entry) => [entry.id, entry.label]));
  return Object.entries(errors || {})
    .filter(([, message]) => Boolean(message))
    .map(([id, message]) => ({ id, message, label: labels.get(id) }))
    .sort((a, b) => (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity));
}

function resolveApiField(campo, fields) {
  const raw = String(campo).replace(/^dados\./, "");
  const direct = fields.find((field) => field.id === raw || field.key === raw);
  if (direct) return direct.id;
  const [head, index, sub] = raw.replace(/\[(\d+)\]/g, ".$1").split(".");
  const field = fields.find((item) => item.id === head || item.key === head);
  if (!field) return null;
  const row = Number(index);
  if (Number.isInteger(row) && index !== "") {
    if (field.type === "lotRows") {
      const column = sub ? field.columns.find((item) => item.key === sub) : field.columns.length === 1 ? field.columns[0] : null;
      if (column) return lotRowFieldId(field.id, row, column.key);
    }
    if (field.type === "repeatable" && sub) {
      const itemField = field.itemFields.find((item) => item.key === sub || item.id === sub);
      if (itemField) return repeatableItemFieldId(field.id, row, itemField.id);
    }
  }
  return field.id;
}

/**
 * Maps `ApiError.erros` (`{ campo: string[] }`) onto form field ids. Accepts
 * field ids, stored keys, `dados.<key>`, and `campo.0.sub` / `campo[0].sub` paths.
 * @returns {{ fieldErrors: Record<string, string>, general: string[] }}
 */
export function mapApiErrors(erros, values) {
  const fieldErrors = {};
  const general = [];
  if (!erros || typeof erros !== "object") return { fieldErrors, general };
  const tipo = values?.tipoControle;
  const fields = [...getIdentificacaoFields(tipo), ...getActivityFields(tipo)];
  for (const [campo, mensagens] of Object.entries(erros)) {
    const message = [].concat(mensagens).filter(Boolean).join(" ");
    if (!message) continue;
    const id = resolveApiField(campo, fields);
    if (id) fieldErrors[id] = fieldErrors[id] ? `${fieldErrors[id]} ${message}` : message;
    else general.push(message);
  }
  return { fieldErrors, general };
}

/** Drops errors for a field and its row cells (`id` and `id-…`). */
export function withoutFieldErrors(errors, id) {
  const next = Object.fromEntries(Object.entries(errors).filter(([key]) => key !== id && !key.startsWith(`${id}-`)));
  return Object.keys(next).length === Object.keys(errors).length ? errors : next;
}

const belongsTo = (errorId, fieldIds) => fieldIds.some((id) => errorId === id || errorId.startsWith(`${id}-`));

/**
 * Per-section status for FormProgress/FormSection.
 * "error" only when errors are being shown; otherwise "complete" | "pending".
 */
export function sectionStatuses(values, { liveErrors, shownErrors, photoCount }) {
  const tipo = normalizeTipoControle(values?.tipoControle);
  const status = (fieldIds, complete) => {
    if (Object.keys(shownErrors).some((id) => belongsTo(id, fieldIds))) return "error";
    if (Object.keys(liveErrors).some((id) => belongsTo(id, fieldIds))) return "pending";
    return complete ? "complete" : "pending";
  };
  const detailIds = getIdentificacaoFields(tipo).map((field) => field.id).filter((id) => DETAIL_FIELD_IDS.includes(id));
  const activityIds = getActivityFields(tipo).map((field) => field.id);
  return {
    [SECTION_IDS.base]: status(["empresa", "tipoControle"], !isBlank(values?.empresa) && Boolean(tipo)),
    [SECTION_IDS.identificacao]: status([...detailIds, "assinaturaIds"], Boolean(tipo) && detailIds.every((id) => !isBlank(values?.[id]))),
    [SECTION_IDS.servico]: status(activityIds, Boolean(tipo) && hasActivityData(values)),
    [SECTION_IDS.evidencias]: photoCount > 0 ? "complete" : "pending",
  };
}

/**
 * Applies a stock lot to Carregamento rows: fills the first empty row or appends one.
 * Quantity keeps the legacy "<quantidade> <unidade>" format.
 */
export function fillLotFromStock(rows, item) {
  const quantidade = `${item.quantidade} ${item.unidade || "kg"}`.trim();
  const list = Array.isArray(rows) ? rows : [];
  const empty = list.findIndex((row) => isBlank(row?.lote) && isBlank(row?.quantidade));
  if (empty >= 0) return list.map((row, index) => (index === empty ? { lote: item.lote, quantidade } : row));
  return [...list, { lote: item.lote, quantidade }];
}

/** Effective company: the user's own when they have exactly one. */
export const effectiveValues = (values, lockedEmpresa) =>
  lockedEmpresa && values.empresa !== lockedEmpresa ? { ...values, empresa: lockedEmpresa } : values;

export const usesStock = (tipo) => isCarregamento(tipo);
