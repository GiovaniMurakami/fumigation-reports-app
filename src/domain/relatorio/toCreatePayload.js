import { dateToIso } from "../../utils/dateTime";
import { formatValue } from "../../utils/formatters";
import { FORMULARIO_TITULO, getActivityFields } from "./fieldDefinitions";
import { buildRepeatable, cleanLotes, cleanLotesQuantidades } from "./serialize";
import { CARREGAMENTO, FUMIGACAO, normalizeTipoControle, tipoUsaLotes } from "./tiposControle";

const str = (values, id) => values[id] || "";

/**
 * Form values -> POST /relatorios body. Produces the same JSON (same keys, key
 * order and value formats) as the legacy `NewReport.jsx` submit for every
 * control type. Run `validateReport` first; this function never throws.
 *
 * - `values.empresa` must already be the effective company (the user's own when they have exactly one).
 * - Catalog/Fumigação fields are stored with `formatValue` (multi-selects become "A | B").
 * - `dataTratamento` falls back to `now` when empty.
 *
 * @param {Record<string, any>} values - see `createInitialValues`
 * @param {{ fotos?: Array<{ url: string, chave: string, nome: string, contentType: string }>, now?: Date }} [options]
 * @returns {object} request body
 */
export function toCreatePayload(values, { fotos = [], now = new Date() } = {}) {
  const tipo = normalizeTipoControle(values.tipoControle);
  const isLoading = tipo === CARREGAMENTO;
  const hasLotes = tipoUsaLotes(tipo);
  const fields = getActivityFields(tipo);

  const lotesQuantidades = isLoading ? cleanLotesQuantidades(values.lotesQuantidades) : [];
  const lotesRelatorio = hasLotes
    ? (isLoading
        ? (Array.isArray(values.lotesQuantidades) ? values.lotesQuantidades : [])
          .map((row) => String(row?.lote ?? "").trim())
          .filter(Boolean)
        : cleanLotes(values.lotes))
    : [];

  const dados = {};
  const dataValue = str(values, "dataTratamento");
  if (dataValue) dados.Data = dataValue;
  for (const field of fields.filter((item) => item.origin === "catalog")) {
    const value = formatValue(values[field.id]);
    if (value) dados[field.key] = value;
  }
  for (const field of fields.filter((item) => item.origin === "extra")) {
    const value = str(values, field.id);
    if (value) dados[field.key] = value;
  }
  for (const field of fields.filter((item) => item.origin === "fumigacao")) {
    const value = formatValue(values[field.id]);
    if (value) dados[field.key] = value;
  }
  for (const field of fields.filter((item) => item.type === "repeatable")) {
    dados[field.key] = buildRepeatable(values[field.id], field.indexKey);
  }
  if (hasLotes) dados.Lotes = lotesRelatorio;
  if (isLoading) {
    dados.Cliente = str(values, "cliente");
    dados.Produto = str(values, "produto");
    dados["Lotes / quantidades"] = lotesQuantidades;
    dados["Placa do veículo"] = str(values, "placaVeiculo");
    dados.Observação = str(values, "observacao");
  }

  return {
    empresa: values.empresa,
    assinaturaIds: values.assinaturaIds,
    cliente: isLoading ? str(values, "cliente") : undefined,
    produto: isLoading ? str(values, "produto") : undefined,
    quantidade: undefined,
    placaVeiculo: isLoading || tipo === FUMIGACAO ? str(values, "placaVeiculo") : undefined,
    dataTratamento: dateToIso(dataValue) || now.toISOString(),
    dataInicio: tipo === FUMIGACAO ? dateToIso(str(values, "dataInicio")) : undefined,
    dataFim: tipo === FUMIGACAO ? dateToIso(str(values, "dataFim")) : undefined,
    lotes: hasLotes ? lotesRelatorio : undefined,
    lotesQuantidades: isLoading ? lotesQuantidades : undefined,
    formularioTitulo: FORMULARIO_TITULO,
    unidadeCliente: isLoading ? undefined : str(values, "unidadeCliente"),
    areaSetor: isLoading ? undefined : str(values, "areaSetor"),
    tipoControle: tipo,
    realizadoPor: isLoading ? undefined : str(values, "realizadoPor"),
    dados,
    fotos,
  };
}
