import { formCatalog } from "../../formTemplates";
import {
  fieldLabel,
  fumigationServiceFields,
  getTrapRows,
  nestRemovalOptions,
  repeatableTrapSections,
  rodentStatusHelp,
  rodentStatusOptions,
  sanitizeField,
  shouldHideField,
  technicianResponsibleLabel,
} from "../../utils/reportFields";
import {
  CAPTURA_POMBOS,
  CARREGAMENTO,
  FUMIGACAO,
  ISCA_ROEDORES,
  RETIRADA_NINHOS,
  SERVICOS_GERAIS,
  TIPOS_CONTROLE,
  normalizeTipoControle,
  secaoDoTipo,
} from "./tiposControle";

/**
 * @typedef {object} FieldDefinition
 * @property {string} id - DOM-safe id; also the key of the field in form `values`
 * @property {string} key - stored key: report property when scope="top", `report.dados` key when scope="dados"
 * @property {"top"|"dados"} scope
 * @property {string} label
 * @property {"text"|"textarea"|"number"|"select"|"multiselect"|"date"|"datetime"|"time"|"plate"|"repeatable"|"lotRows"} type
 * @property {"identificacao"|"catalog"|"extra"|"fumigacao"|"carregamento"|"lotes"|"repeatable"} origin - how the create payload stores it
 * @property {string[]} [options] - static options
 * @property {"empresas"|"tiposControle"|"empresa.unidades"|"empresa.areasSetores"|"funcionarios"|"clientes"|"assinaturas"} [optionsSource] - dynamic options
 * @property {boolean} [required]
 * @property {string} [hint]
 * @property {string} [tooltip] - short explanation of a technical term
 * @property {"text"|"numeric"|"decimal"} [inputMode]
 * @property {string} [placeholder]
 * @property {number} [rows]
 * @property {boolean} [withNow] - date field offers the "Agora" shortcut
 * @property {string[]} [hiddenFor] - control types where the field is not shown/sent
 * @property {string[]} [mirrors] - `dados` keys that duplicate this top-level value
 * @property {string} [legacyId] - key used for this value by the legacy NewReport.jsx state
 * Repeatable only:
 * @property {FieldDefinition[]} [itemFields] - keys are the stored keys inside each item
 * @property {"Item"|"Ponto"} [indexKey] - 1-based index key added to each stored item
 * @property {string} [itemLabel] - "Ninho", "Ponto", "Armadilha", "Isca"
 * @property {string} [addLabel]
 * @property {string[]} [legend] - help lines shown above the items
 * lotRows only:
 * @property {Array<{ key: string, label: string, placeholder?: string }>} [columns]
 * @property {boolean} [stockPicker] - offer picking lots from available stock
 */

const slug = (value) =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Short explanations for technical terms, by stored key. */
export const TOOLTIPS = {
  "Metragem cúbica": "Volume total do espaço tratado, em metros cúbicos (m³).",
  Dosagem: "Quantidade de fumigante aplicada por volume tratado (ex.: g/m³).",
  "Quantidade de bandejas colocadas": "Número de bandejas com pastilhas de fumigante distribuídas no início.",
  "Quantidade de bandejas retiradas": "Número de bandejas recolhidas ao final da exposição.",
  "Identificador do reagente utilizado": "Lote ou código do reagente/pastilha usado na fumigação.",
  "Volume utilizado - ML": "Volume de calda aplicado, em mililitros.",
  "Dias de exposição": "Quantos dias a armadilha ficou exposta desde a última troca.",
  Produtos: "Selecione todos os produtos aplicados no serviço.",
  Plataforma: "Indica se houve uso de plataforma elevatória e de quem era.",
  Interno: "Serviço realizado na área interna.",
  Externo: "Serviço realizado na área externa.",
  Status: "Situação da isca na vistoria: CO consumido, DE desgastado, AU ausente, OB obstruído, IN intacto.",
  "Remoção de ninhos": "Como o ninho foi tratado: só removido ou com aplicação de repelente.",
  "Placa do veículo": "Placa no padrão antigo (ABC1234) ou Mercosul (ABC1D23).",
};

const NUMBER_KEYS = new Set([
  "Volume utilizado - ML",
  "Dias de exposição",
  "Quantidade capturado",
  "Quantidade de bandejas colocadas",
  "Quantidade de bandejas retiradas",
  "Quantidade de ninhos removidos",
  "Quantidade Ovos",
  "Quantidade Filhotes",
]);

const PLACEHOLDERS = {
  "Metragem cúbica": "Ex.: 1.200",
  Dosagem: "Ex.: 2 g/m³",
  "Volume utilizado - ML": "Ex.: 500",
  "Dias de exposição": "Ex.: 7",
};

function textType(key) {
  if (NUMBER_KEYS.has(key)) return "number";
  if (/^Observaç/i.test(key)) return "textarea";
  return "text";
}

function catalogType(field, key) {
  switch (field.type) {
    case "caixas_de_selecao":
      return "multiselect";
    case "multipla_escolha":
    case "lista_suspensa":
    case "grade_multipla_escolha":
      return "select";
    case "paragrafo":
      return "textarea";
    case "data":
      return "datetime";
    case "hora":
      return "time";
    default:
      return textType(key);
  }
}

function decorate(definition) {
  const meta = {};
  if (TOOLTIPS[definition.key] && !definition.tooltip) meta.tooltip = TOOLTIPS[definition.key];
  if (PLACEHOLDERS[definition.key] && !definition.placeholder) meta.placeholder = PLACEHOLDERS[definition.key];
  if (definition.type === "number" && !definition.inputMode) meta.inputMode = "decimal";
  if (definition.type === "textarea" && !definition.rows) meta.rows = 3;
  return { required: false, ...definition, ...meta };
}

function fromCatalog(field) {
  const key = fieldLabel(field);
  return decorate({
    id: `${slug(key) || "campo"}-${String(field.entryId).replace(/^entry\./, "")}`,
    key,
    scope: "dados",
    origin: "catalog",
    label: key,
    type: catalogType(field, key),
    options: field.options?.length ? [...field.options] : undefined,
    hint: field.description || undefined,
    legacyId: field.entryId,
  });
}

function catalogFields(sectionName) {
  if (!sectionName || sectionName === "Fumigação") return [];
  return (formCatalog.sections[sectionName] || [])
    .filter((field) => !shouldHideField(field, sectionName))
    .map(sanitizeField)
    .map(fromCatalog);
}

const plateField = (overrides) => decorate({
  id: "placaVeiculo",
  key: "placaVeiculo",
  scope: "top",
  origin: "top",
  label: "Placa do veículo",
  type: "plate",
  placeholder: "Ex.: ABC1D23",
  tooltip: TOOLTIPS["Placa do veículo"],
  ...overrides,
});

const FUMIGACAO_SERVICE_IDS = {
  "Metragem cúbica": "metragemCubica",
  Dosagem: "dosagem",
  "Quantidade de bandejas colocadas": "bandejasColocadas",
  "Responsável por colocar": "responsavelColocar",
  "Quantidade de bandejas retiradas": "bandejasRetiradas",
  "Responsável por retirar": "responsavelRetirar",
  "Identificador do reagente utilizado": "identificadorReagente",
};

function fumigacaoFields() {
  return [
    decorate({
      id: "lotes",
      key: "lotes",
      scope: "top",
      origin: "lotes",
      label: "Lotes",
      type: "lotRows",
      columns: [{ key: "lote", label: "Lote", placeholder: "Ex.: LT-2026-0842" }],
      addLabel: "Adicionar outro lote",
      mirrors: ["Lotes"],
      legacyId: "fumigationLotes",
    }),
    decorate({ id: "dataInicio", key: "dataInicio", scope: "top", origin: "top", label: "Data início", type: "datetime", legacyId: "entry.1661451672" }),
    decorate({ id: "dataFim", key: "dataFim", scope: "top", origin: "top", label: "Data fim", type: "datetime", legacyId: "entry.2031509747" }),
    ...fumigationServiceFields.map((field) => decorate({
      id: FUMIGACAO_SERVICE_IDS[field.key] || slug(field.key),
      key: field.key,
      scope: "dados",
      origin: "fumigacao",
      label: field.label,
      type: textType(field.key),
      legacyId: field.key,
    })),
    plateField({ legacyId: "fumigacao_placa_veiculo" }),
  ];
}

function carregamentoFields() {
  return [
    decorate({
      id: "lotesQuantidades",
      key: "lotesQuantidades",
      scope: "top",
      origin: "lotes",
      label: "Lotes e quantidades",
      type: "lotRows",
      required: true,
      columns: [
        { key: "lote", label: "Lote", placeholder: "Ex.: LT-2026-0842" },
        { key: "quantidade", label: "Quantidade", placeholder: "Ex.: 24.000 kg" },
      ],
      addLabel: "Adicionar outro lote",
      stockPicker: true,
      mirrors: ["Lotes / quantidades", "Lotes"],
      hint: "Informe lote e quantidade em todas as linhas.",
      legacyId: "loadingLots",
    }),
    decorate({ id: "cliente", key: "cliente", scope: "top", origin: "carregamento", label: "Cliente", type: "select", optionsSource: "clientes", mirrors: ["Cliente"], legacyId: "carregamento_cliente" }),
    decorate({ id: "produto", key: "produto", scope: "top", origin: "carregamento", label: "Produto", type: "text", mirrors: ["Produto"], legacyId: "carregamento_produto" }),
    plateField({ origin: "carregamento", mirrors: ["Placa do veículo"], legacyId: "carregamento_placa_veiculo" }),
    decorate({ id: "observacao", key: "Observação", scope: "dados", origin: "carregamento", label: "Observação", type: "textarea", legacyId: "carregamento_observacao" }),
  ];
}

const nestItemFields = () => [
  decorate({ id: "remocao", key: "Remoção de ninhos", scope: "dados", origin: "repeatable", label: "Remoção de ninhos", type: "select", options: [...nestRemovalOptions] }),
  decorate({ id: "ninhosRemovidos", key: "Quantidade de ninhos removidos", scope: "dados", origin: "repeatable", label: "Quantidade de ninhos removidos", type: "number" }),
  decorate({ id: "ovos", key: "Quantidade Ovos", scope: "dados", origin: "repeatable", label: "Quantidade Ovos", type: "number" }),
  decorate({ id: "filhotes", key: "Quantidade Filhotes", scope: "dados", origin: "repeatable", label: "Quantidade Filhotes", type: "number" }),
  decorate({ id: "observacao", key: "Observação", scope: "dados", origin: "repeatable", label: "Observação", type: "textarea" }),
];

const rodentItemFields = () => [
  decorate({ id: "status", key: "Status", scope: "dados", origin: "repeatable", label: "Status", type: "select", options: [...rodentStatusOptions] }),
  decorate({ id: "observacao", key: "Observação", scope: "dados", origin: "repeatable", label: "Observação", type: "text" }),
];

function trapField(sectionName) {
  const isLuminosa = sectionName.includes("luminosas");
  const rows = getTrapRows(formCatalog.sections[sectionName] || []);
  return decorate({
    id: "armadilhas",
    key: sectionName,
    scope: "dados",
    origin: "repeatable",
    label: isLuminosa ? "Armadilhas" : "Iscas",
    type: "repeatable",
    indexKey: "Item",
    itemLabel: isLuminosa ? "Armadilha" : "Isca",
    addLabel: isLuminosa ? "Adicionar armadilha" : "Adicionar isca",
    itemFields: rows.map((row) => decorate({
      id: slug(row.name),
      key: row.name,
      scope: "dados",
      origin: "repeatable",
      label: row.name,
      type: "select",
      options: [...row.options],
      tooltip: "Faixa de insetos capturados nesta armadilha.",
    })),
    legacyId: sectionName,
  });
}

function buildActivityFields(tipo) {
  const sectionName = secaoDoTipo(tipo);
  if (!sectionName) return [];
  if (tipo === FUMIGACAO) return fumigacaoFields();
  if (tipo === CARREGAMENTO) return carregamentoFields();
  const fields = catalogFields(sectionName);
  if (tipo === CAPTURA_POMBOS) {
    fields.push(
      decorate({ id: "quantidadeCapturado", key: "Quantidade capturado", scope: "dados", origin: "extra", label: "Quantidade capturado", type: "number", legacyId: "captura_pombos_quantidade" }),
      decorate({ id: "observacao", key: "Observação", scope: "dados", origin: "extra", label: "Observação", type: "textarea", legacyId: "captura_pombos_observacao" }),
    );
  }
  if (tipo === SERVICOS_GERAIS) {
    fields.push(decorate({ id: "observacao", key: "Observação", scope: "dados", origin: "extra", label: "Observação do serviço", type: "textarea", rows: 4, legacyId: "servicos_gerais_observacao" }));
  }
  if (tipo === RETIRADA_NINHOS) {
    fields.push(decorate({
      id: "ninhos",
      key: "Captura de ninhos",
      scope: "dados",
      origin: "repeatable",
      label: "Ninhos",
      type: "repeatable",
      indexKey: "Item",
      itemLabel: "Ninho",
      addLabel: "Adicionar ninho",
      itemFields: nestItemFields(),
      legacyId: sectionName,
    }));
  }
  if (tipo === ISCA_ROEDORES) {
    fields.push(decorate({
      id: "iscasRoedores",
      key: "Isca roedores",
      scope: "dados",
      origin: "repeatable",
      label: "Pontos de isca",
      type: "repeatable",
      indexKey: "Ponto",
      itemLabel: "Ponto",
      addLabel: "Adicionar ponto",
      legend: [...rodentStatusHelp],
      itemFields: rodentItemFields(),
      legacyId: sectionName,
    }));
  }
  if (repeatableTrapSections.has(sectionName)) fields.push(trapField(sectionName));
  return fields;
}

const cache = new Map();

/**
 * Ordered activity ("Dados do serviço") fields for a control type, exactly as the
 * legacy create form renders them. Aliases are accepted. Unknown type -> [].
 * @param {string} tipo
 * @returns {FieldDefinition[]}
 */
export function getActivityFields(tipo) {
  const canonical = normalizeTipoControle(tipo);
  if (!cache.has(canonical)) cache.set(canonical, Object.freeze(buildActivityFields(canonical)));
  return cache.get(canonical);
}

/** Identification fields (section 02 + empresa/controle), in display order. */
export const IDENTIFICACAO_FIELDS = Object.freeze([
  decorate({ id: "empresa", key: "empresa", scope: "top", origin: "identificacao", label: "Empresa", type: "select", optionsSource: "empresas", required: true }),
  decorate({ id: "tipoControle", key: "tipoControle", scope: "top", origin: "identificacao", label: "Controle", type: "select", options: [...TIPOS_CONTROLE], optionsSource: "tiposControle", required: true, legacyId: "entry.1424091944" }),
  decorate({ id: "unidadeCliente", key: "unidadeCliente", scope: "top", origin: "identificacao", label: "Unidade / Cliente", type: "select", optionsSource: "empresa.unidades", hiddenFor: [CARREGAMENTO], legacyId: "entry.1721614377" }),
  decorate({ id: "areaSetor", key: "areaSetor", scope: "top", origin: "identificacao", label: "Área / setor", type: "select", optionsSource: "empresa.areasSetores", hiddenFor: [CARREGAMENTO], legacyId: "entry.1994831449" }),
  decorate({ id: "realizadoPor", key: "realizadoPor", scope: "top", origin: "identificacao", label: technicianResponsibleLabel, type: "select", optionsSource: "funcionarios", hiddenFor: [CARREGAMENTO], legacyId: "entry.558955180" }),
  decorate({ id: "dataTratamento", key: "dataTratamento", scope: "top", origin: "identificacao", label: "Data", type: "datetime", withNow: true, mirrors: ["Data"], hint: "Se ficar em branco, usamos a data e hora do envio.", legacyId: "entry.1365655116" }),
  decorate({ id: "assinaturaIds", key: "assinaturaIds", scope: "top", origin: "identificacao", label: "Assinaturas no PDF", type: "multiselect", optionsSource: "assinaturas", hint: "Selecione quem deve aparecer no documento.", legacyId: "assinaturaIds" }),
]);

/** Identification fields visible for a control type (Carregamento hides unidade/área/técnico). */
export function getIdentificacaoFields(tipo) {
  const canonical = normalizeTipoControle(tipo);
  return IDENTIFICACAO_FIELDS.filter((field) => !field.hiddenFor?.includes(canonical));
}

/** Every field (identification + activity) for a control type. */
export function getAllFields(tipo) {
  return [...getIdentificacaoFields(tipo), ...getActivityFields(tipo)];
}

/** Finds a field definition by id for a control type. */
export function findField(tipo, id) {
  return getAllFields(tipo).find((field) => field.id === id) || null;
}

/** Title of the activity section, as in the legacy form. */
export function activitySectionTitle(tipo) {
  const canonical = normalizeTipoControle(tipo);
  const sectionName = secaoDoTipo(canonical);
  if (sectionName === "Fumigação") return "Dados do serviço";
  return (sectionName || canonical).trim();
}

/** DOM id of a field inside a repeatable item (for errors/focus). */
export const repeatableItemFieldId = (fieldId, index, itemFieldId) => `${fieldId}-${index}-${itemFieldId}`;

/** DOM id of a cell in a lot row (column "lote" | "quantidade"). */
export const lotRowFieldId = (fieldId, index, column) => `${fieldId}-${index}-${column}`;

export const FORMULARIO_TITULO = formCatalog.formTitle;
