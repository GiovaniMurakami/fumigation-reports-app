import { getActivityFields, isFumigacao, normalizeTipoControle, tipoUsaLotes } from "../../../domain/relatorio";
import { technicianResponsibleLabel } from "../../../utils/reportFields";
import { CHAVE_DATA_AERACAO, relatorioEstaAerado } from "../../../utils/reportAccess";
import { formatDate, formatValue } from "../../../utils/formatters";

export const AERACAO_TOOLTIP =
  "Aeração é a ventilação do ambiente após a fumigação, para dispersar o gás antes da liberação. Registre data, hora e fotos como evidência.";
export const LINK_PUBLICO_TOOLTIP =
  "Qualquer pessoa com o link vê o relatório e as fotos, sem login. Revogue quando não precisar mais.";

/** Display name of the control type (legacy aliases mapped). */
export const tipoLabel = (item) => normalizeTipoControle(item?.tipoControle) || "";

/** Lots other than the O.S. number itself. */
export const reportLots = (item) =>
  (Array.isArray(item?.lotes) ? item.lotes : []).filter((lote) => lote && lote !== item.numeroOs);

export const reportLotQuantities = (item) =>
  Array.isArray(item?.lotesQuantidades)
    ? item.lotesQuantidades.filter((linha) => linha?.lote || linha?.quantidade)
    : [];

export const usesLots = (item) => tipoUsaLotes(item?.tipoControle);

/** Aeration state of a Fumigação report: `{ aerado, data }`, or null for other types. */
export function aeracaoStatus(item) {
  if (!isFumigacao(item?.tipoControle)) return null;
  const aerado = relatorioEstaAerado(item.dados);
  return { aerado, data: aerado ? item.dados?.[CHAVE_DATA_AERACAO] || "" : "" };
}

/** `dados` keys already shown in the identification card (legacy rule). */
function duplicatedDataKeys(item, lotesQuantidades) {
  const keys = new Set(["Data", "Controle", "Tipo de controle", "Tipo de Controle", "Lotes", "Lotes / quantidades"]);
  if (item.empresa) keys.add("Empresa");
  if (item.cliente) keys.add("Cliente");
  if (item.produto) keys.add("Produto");
  if (item.quantidade || lotesQuantidades.length) keys.add("Quantidade");
  if (item.placaVeiculo) keys.add("Placa do veículo");
  if (item.unidadeCliente) {
    keys.add("Unidade do cliente");
    keys.add("Unidade / Cliente");
  }
  if (item.areaSetor) {
    keys.add("Área/Setor");
    keys.add("Área/Setor ");
    keys.add("Área / setor");
  }
  if (item.realizadoPor) {
    keys.add("Realizado por:");
    keys.add(technicianResponsibleLabel);
  }
  return keys;
}

/** Repeatable answers are arrays of plain objects (not photo descriptors). */
export const isRepeatableValue = (value) =>
  Array.isArray(value)
  && value.length > 0
  && value.every((row) => row && typeof row === "object" && !Array.isArray(row) && !row.url && !row.nome);

/**
 * "Dados do serviço" entries `[key, value]`: every non-empty `dados` key not
 * duplicated by the identification card, ordered like the form for this type
 * (unknown keys keep their stored order after the known ones).
 */
export function serviceDataEntries(item) {
  const hidden = duplicatedDataKeys(item, reportLotQuantities(item));
  const entries = Object.entries(item.dados || {}).filter(([key, value]) => !hidden.has(key) && formatValue(value));
  const order = new Map(getActivityFields(item.tipoControle).map((field, index) => [field.key, index]));
  return entries
    .map((entry, index) => ({ entry, rank: order.has(entry[0]) ? order.get(entry[0]) : order.size + index }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ entry }) => entry);
}

/** Stable key for a stored photo (index disambiguates duplicated uploads). */
export const photoKey = (photo, index) => `${photo?.chave || photo?.url || "foto"}#${index}`;

/** WhatsApp message, identical to the legacy one. */
export function whatsAppMessage(item, url) {
  const lotes = (item.lotes || []).map((lote) => `• ${lote}`).join("\n") || `• ${item.numeroOs || item.id}`;
  return [
    `*${item.tipoControle || "Relatório de controle de pragas"} — Bio Safe Pest*`,
    "",
    "*O.S. / identificador:*",
    lotes,
    "",
    `*Data:* ${formatDate(item.dataTratamento)}`,
    "",
    `*Relatório completo:* ${url}`,
  ].join("\n");
}
