// Verbatim port of the legacy NewReport.jsx `submit` body builder, used as the
// reference for toCreatePayload equivalence tests.
import { formCatalog } from "../../../formTemplates";
import { dateToIso } from "../../../utils/dateTime";
import { formatValue, valueOf } from "../../../utils/formatters";
import {
  fieldLabel,
  fumigationServiceFields,
  masterFieldIds,
  repeatableTrapSections,
  sanitizeField,
  shouldHideField,
} from "../../../utils/reportFields";
import { getActivityFields, IDENTIFICACAO_FIELDS } from "../fieldDefinitions";

const fumigationStartDateId = "entry.1661451672";
const fumigationEndDateId = "entry.2031509747";

/** New form values -> legacy component state, via each field's `legacyId`. */
export function toLegacyState(values) {
  const form = { empresa: values.empresa, assinaturaIds: values.assinaturaIds, dadosIniciais: {}, dadosAtividade: {} };
  const repeatableValues = {};
  let loadingLots = [{ lote: "", quantidade: "" }];
  let fumigationLotes = [""];
  for (const field of IDENTIFICACAO_FIELDS) {
    if (field.legacyId?.startsWith("entry.")) form.dadosIniciais[field.legacyId] = values[field.id];
  }
  for (const field of getActivityFields(values.tipoControle)) {
    const value = values[field.id];
    if (field.id === "lotesQuantidades") loadingLots = value;
    else if (field.id === "lotes") fumigationLotes = value;
    else if (field.type === "repeatable") repeatableValues[field.legacyId] = value;
    else form.dadosAtividade[field.legacyId] = value;
  }
  return { form, repeatableValues, loadingLots, fumigationLotes };
}

export function legacyCreatePayload({ form, repeatableValues, loadingLots, fumigationLotes }, { fotos = [], now }) {
  const controle = valueOf(form.dadosIniciais, "entry.1424091944");
  const isLoadingReport = controle === "Carregamento";
  const sectionName = formCatalog.controlToSection[controle];
  const hasLotes = sectionName === "Fumigação" || sectionName === "Carregamento";
  const rawActivityFields = sectionName ? formCatalog.sections[sectionName] || [] : [];
  const activityFields =
    sectionName === "Fumigação"
      ? []
      : rawActivityFields.filter((field) => !shouldHideField(field, sectionName)).map(sanitizeField);
  const initialFields = formCatalog.initialFields.filter(
    (field) =>
      field.entryId !== "entry.2017707091" &&
      field.entryId !== "entry.1424091944" &&
      !masterFieldIds.has(field.entryId),
  );
  const dataValue = valueOf(form.dadosIniciais, "entry.1365655116");
  const empresaRelatorio = form.empresa;

  const baseFields = Object.fromEntries(
    initialFields
      .map((field) => [fieldLabel(field), valueOf(form.dadosIniciais, field.entryId)])
      .filter(([, value]) => value),
  );
  const activityValues = { ...form.dadosAtividade };
  const dados = Object.fromEntries(
    activityFields
      .map((field) => [fieldLabel(field), formatValue(activityValues[field.entryId])])
      .filter(([, value]) => value),
  );
  const fumigationDados =
    sectionName === "Fumigação"
      ? Object.fromEntries(
          fumigationServiceFields
            .map((field) => [field.key, formatValue(activityValues[field.key])])
            .filter(([, value]) => value),
        )
      : {};
  if (sectionName === "Captura de pombos" && valueOf(form.dadosAtividade, "captura_pombos_quantidade"))
    dados["Quantidade capturado"] = valueOf(form.dadosAtividade, "captura_pombos_quantidade");
  if (sectionName === "Captura de pombos" && valueOf(form.dadosAtividade, "captura_pombos_observacao"))
    dados.Observação = valueOf(form.dadosAtividade, "captura_pombos_observacao");
  if (sectionName === "Serviços Gerais" && valueOf(form.dadosAtividade, "servicos_gerais_observacao"))
    dados.Observação = valueOf(form.dadosAtividade, "servicos_gerais_observacao");
  const repeatableDados = repeatableTrapSections.has(sectionName)
    ? {
        [sectionName]: (repeatableValues[sectionName] || [])
          .map((item, index) => ({ Item: index + 1, ...item }))
          .filter((item) => Object.entries(item).some(([key, value]) => key !== "Item" && formatValue(value))),
      }
    : {};
  const nestDados =
    sectionName === "Captura de ninhos"
      ? {
          "Captura de ninhos": (repeatableValues[sectionName] || [])
            .map((item, index) => ({ Item: index + 1, ...item }))
            .filter((item) => Object.entries(item).some(([key, value]) => key !== "Item" && formatValue(value))),
        }
      : {};
  const rodentDados =
    sectionName === "Isca roedores - Ratol / GS"
      ? {
          "Isca roedores": (repeatableValues[sectionName] || [])
            .map((item, index) => ({ Ponto: index + 1, ...item }))
            .filter((item) => Object.entries(item).some(([key, value]) => key !== "Ponto" && formatValue(value))),
        }
      : {};
  const dataTratamento = dateToIso(dataValue) || now.toISOString();
  const dataInicio = controle === "Fumigação" ? dateToIso(valueOf(form.dadosAtividade, fumigationStartDateId)) : undefined;
  const dataFim = controle === "Fumigação" ? dateToIso(valueOf(form.dadosAtividade, fumigationEndDateId)) : undefined;
  const lotesRelatorio = hasLotes
    ? isLoadingReport
      ? loadingLots.map((item) => item.lote.trim()).filter(Boolean)
      : fumigationLotes.map((lote) => lote.trim()).filter(Boolean)
    : [];
  const lotesQuantidades = isLoadingReport
    ? loadingLots
        .map((item) => ({ lote: item.lote.trim(), quantidade: item.quantidade.trim() }))
        .filter((item) => item.lote || item.quantidade)
    : [];

  return {
    empresa: empresaRelatorio,
    assinaturaIds: form.assinaturaIds,
    cliente: controle === "Carregamento" ? valueOf(form.dadosAtividade, "carregamento_cliente") : undefined,
    produto: controle === "Carregamento" ? valueOf(form.dadosAtividade, "carregamento_produto") : undefined,
    quantidade: undefined,
    placaVeiculo:
      controle === "Carregamento"
        ? valueOf(form.dadosAtividade, "carregamento_placa_veiculo")
        : controle === "Fumigação"
          ? valueOf(form.dadosAtividade, "fumigacao_placa_veiculo")
          : undefined,
    dataTratamento,
    dataInicio,
    dataFim,
    lotes: hasLotes ? lotesRelatorio : undefined,
    lotesQuantidades: isLoadingReport ? lotesQuantidades : undefined,
    formularioTitulo: formCatalog.formTitle,
    unidadeCliente: isLoadingReport ? undefined : valueOf(form.dadosIniciais, "entry.1721614377"),
    areaSetor: isLoadingReport ? undefined : valueOf(form.dadosIniciais, "entry.1994831449"),
    tipoControle: controle,
    realizadoPor: isLoadingReport ? undefined : valueOf(form.dadosIniciais, "entry.558955180"),
    dados: {
      ...baseFields,
      ...dados,
      ...fumigationDados,
      ...repeatableDados,
      ...nestDados,
      ...rodentDados,
      ...(hasLotes ? { Lotes: lotesRelatorio } : {}),
      ...(controle === "Carregamento"
        ? {
            Cliente: valueOf(form.dadosAtividade, "carregamento_cliente"),
            Produto: valueOf(form.dadosAtividade, "carregamento_produto"),
            "Lotes / quantidades": lotesQuantidades,
            "Placa do veículo": valueOf(form.dadosAtividade, "carregamento_placa_veiculo"),
            Observação: valueOf(form.dadosAtividade, "carregamento_observacao"),
          }
        : {}),
    },
    fotos,
  };
}
