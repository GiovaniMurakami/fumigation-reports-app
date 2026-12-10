import { dateToIso } from "../../utils/dateTime";
import { getActivityFields, getIdentificacaoFields, lotRowFieldId, repeatableItemFieldId } from "./fieldDefinitions";
import { trimString } from "./serialize";
import { CARREGAMENTO, normalizeTipoControle, TIPOS_CONTROLE } from "./tiposControle";

export const MESSAGES = {
  empresa: "Selecione a empresa do relatório.",
  tipoControle: "Selecione o controle.",
  tipoInvalido: "Controle desconhecido.",
  lotesVazio: "Informe ao menos um lote com quantidade no carregamento.",
  loteSemQuantidade: "Informe a quantidade deste lote.",
  quantidadeSemLote: "Informe o lote desta quantidade.",
  lotesParciais: "Informe lote e quantidade em todas as linhas do carregamento.",
  dataFimAntes: "A data de fim não pode ser anterior à data de início.",
  dataInvalida: "Informe uma data válida.",
  numero: "Informe apenas números (ex.: 12 ou 12,5).",
  placa: "Placa fora do padrão (ABC1234 ou ABC1D23). Confira antes de salvar.",
};

const NUMBER_PATTERN = /^-?(\d{1,3}(\.\d{3})+|\d+)([.,]\d+)?$/;
const PLATE_PATTERN = /^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/;

/** "12", "12,5", "1.200", "1.200,5", "12.5" are numeric. Empty is valid (fields are optional). */
export const isNumeric = (value) => {
  const text = trimString(value);
  return !text || NUMBER_PATTERN.test(text);
};

/** Old (ABC1234) or Mercosul (ABC1D23) plate, case-insensitive, optional dash. */
export const isValidPlate = (value) => {
  const text = trimString(value).toUpperCase();
  return !text || PLATE_PATTERN.test(text);
};

/**
 * Blocking validation for create/edit. Returns `{ [fieldId]: message }` (empty
 * object = valid). Ids match field definition ids, or
 * `lotRowFieldId(...)` / `repeatableItemFieldId(...)` for row cells, so they can
 * be passed straight to <ErrorSummary> and FormField `error` props.
 *
 * Rules: empresa and controle required; Carregamento needs ≥1 complete
 * lot/quantity row and no partial rows; dataFim ≥ dataInicio; dates parseable;
 * number fields numeric (also inside repeatables).
 * @param {Record<string, any>} values
 * @returns {Record<string, string>}
 */
export function validateReport(values) {
  const errors = {};
  const tipo = normalizeTipoControle(values?.tipoControle);
  if (!trimString(values?.empresa)) errors.empresa = MESSAGES.empresa;
  if (!tipo) errors.tipoControle = MESSAGES.tipoControle;
  else if (!TIPOS_CONTROLE.includes(tipo)) errors.tipoControle = MESSAGES.tipoInvalido;
  if (!tipo) return errors;

  if (tipo === CARREGAMENTO) {
    const rows = Array.isArray(values.lotesQuantidades) ? values.lotesQuantidades : [];
    let complete = 0;
    rows.forEach((row, index) => {
      const lote = trimString(row?.lote);
      const quantidade = trimString(row?.quantidade);
      if (lote && quantidade) complete += 1;
      else if (lote) errors[lotRowFieldId("lotesQuantidades", index, "quantidade")] = MESSAGES.loteSemQuantidade;
      else if (quantidade) errors[lotRowFieldId("lotesQuantidades", index, "lote")] = MESSAGES.quantidadeSemLote;
    });
    const partial = Object.keys(errors).some((key) => key.startsWith("lotesQuantidades-"));
    if (partial) errors.lotesQuantidades = MESSAGES.lotesParciais;
    else if (!complete) errors.lotesQuantidades = MESSAGES.lotesVazio;
  }

  for (const id of ["dataTratamento", "dataInicio", "dataFim"]) {
    const raw = trimString(values[id]);
    if (raw && !dateToIso(raw)) errors[id] = MESSAGES.dataInvalida;
  }
  const inicio = dateToIso(trimString(values.dataInicio));
  const fim = dateToIso(trimString(values.dataFim));
  if (inicio && fim && fim < inicio) errors.dataFim = MESSAGES.dataFimAntes;

  const fields = [...getIdentificacaoFields(tipo), ...getActivityFields(tipo)];
  for (const field of fields) {
    if (field.type === "number" && !isNumeric(values[field.id])) errors[field.id] = MESSAGES.numero;
    if (field.type === "repeatable") {
      const items = Array.isArray(values[field.id]) ? values[field.id] : [];
      items.forEach((item, index) => {
        for (const itemField of field.itemFields) {
          if (itemField.type === "number" && !isNumeric(item?.[itemField.key])) {
            errors[repeatableItemFieldId(field.id, index, itemField.id)] = MESSAGES.numero;
          }
        }
      });
    }
  }
  return errors;
}

/**
 * Non-blocking warnings (soft checks), same shape as `validateReport`.
 * Currently: plate format.
 * @param {Record<string, any>} values
 * @returns {Record<string, string>}
 */
export function getReportWarnings(values) {
  const warnings = {};
  const tipo = normalizeTipoControle(values?.tipoControle);
  const hasPlate = getActivityFields(tipo).some((field) => field.type === "plate");
  if (hasPlate && !isValidPlate(values.placaVeiculo)) warnings.placaVeiculo = MESSAGES.placa;
  return warnings;
}

/** Convenience: `true` when `validateReport` found nothing. */
export const isReportValid = (values) => Object.keys(validateReport(values)).length === 0;
