import { getActivityFields, getIdentificacaoFields, IDENTIFICACAO_FIELDS } from "./fieldDefinitions";
import { normalizeTipoControle } from "./tiposControle";

/** Empty value for a field type, matching the legacy form defaults. */
export function emptyValueFor(field) {
  switch (field.type) {
    case "multiselect":
      return [];
    case "repeatable":
      return [{}];
    case "lotRows":
      return field.columns.length > 1
        ? [Object.fromEntries(field.columns.map((column) => [column.key, ""]))]
        : [""];
    default:
      return "";
  }
}

/** Empty values for every activity field of a control type. */
export function activityDefaults(tipo) {
  return Object.fromEntries(getActivityFields(tipo).map((field) => [field.id, emptyValueFor(field)]));
}

/**
 * Initial form values for the create flow.
 * Shape: `{ [fieldId]: value }` for identification + activity fields, plus `fotos: []`.
 * @param {{ empresa?: string, tipoControle?: string }} [preset]
 */
export function createInitialValues({ empresa = "", tipoControle = "" } = {}) {
  const tipo = normalizeTipoControle(tipoControle);
  const identificacao = Object.fromEntries(IDENTIFICACAO_FIELDS.map((field) => [field.id, emptyValueFor(field)]));
  return {
    ...identificacao,
    empresa,
    tipoControle: tipo,
    ...activityDefaults(tipo),
    fotos: [],
  };
}

/**
 * Switching the control type resets every activity value (legacy behaviour)
 * and keeps identification values.
 */
export function changeTipoControle(values, tipoControle) {
  const tipo = normalizeTipoControle(tipoControle);
  const identificacao = Object.fromEntries(IDENTIFICACAO_FIELDS.map((field) => [field.id, values[field.id]]));
  return { ...identificacao, tipoControle: tipo, ...activityDefaults(tipo), fotos: values.fotos ?? [] };
}

/** Switching the company clears unidade, área and the selected signatures (legacy behaviour). */
export function changeEmpresa(values, empresa) {
  return { ...values, empresa, unidadeCliente: "", areaSetor: "", assinaturaIds: [] };
}

/** Field ids that are visible/editable for the current control type. */
export function visibleFieldIds(tipo) {
  return [...getIdentificacaoFields(tipo), ...getActivityFields(tipo)].map((field) => field.id);
}
