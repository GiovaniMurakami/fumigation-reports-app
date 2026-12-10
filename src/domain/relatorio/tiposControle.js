export const CARREGAMENTO = "Carregamento";
export const FUMIGACAO = "Fumigação";
export const SERVICOS_GERAIS = "Serviços Gerais";
export const CAPTURA_POMBOS = "Captura de pombos";
export const RETIRADA_NINHOS = "Retirada de ninhos";
export const ISCA_ROEDORES = "Isca roedores - Ratol / GS";

/** The 14 control types offered by the create form, in display order. */
export const TIPOS_CONTROLE = [
  "Captura de pombos",
  "Retirada de ninhos",
  "Isca roedores - Ratol / GS",
  "Armadilhas luminósas",
  "Arm. Feromônio - Coleópteros",
  "Arm. Feromônio - Lepidópteros",
  "Pulverização Manual",
  "Aplicação de Mata-mato",
  "Fumigação",
  "Carregamento",
  "Termonebulização",
  "Limpeza de armazém",
  "Serviços de manutenção",
  "Serviços Gerais",
];

/** Legacy spellings still present in stored reports. */
export const TIPO_ALIASES = {
  "Arm. Feromônio - Epdópterus": "Arm. Feromônio - Lepidópteros",
  "Arm. Feromônio - Coleopterus": "Arm. Feromônio - Coleópteros",
};

/** Control type -> catalog section name (keys of `formCatalog.sections`). */
export const SECAO_POR_TIPO = {
  "Captura de pombos": "Captura de pombos",
  "Retirada de ninhos": "Captura de ninhos",
  "Isca roedores - Ratol / GS": "Isca roedores - Ratol / GS",
  "Armadilhas luminósas": "Armadilhas luminosas ",
  "Arm. Feromônio - Coleópteros": "Armadilhas feromônio - Coleópteros",
  "Arm. Feromônio - Lepidópteros": "Armadilhas feromônio - Lepidópteros",
  "Pulverização Manual": "Pulverização - Manual",
  "Aplicação de Mata-mato": "Pulverização - Mecanizada",
  "Fumigação": "Fumigação",
  "Carregamento": "Carregamento",
  "Termonebulização": "Termonebulização ",
  "Limpeza de armazém": "Controle e limpeza estrutural",
  "Serviços de manutenção": "Serviços de manutenção",
  "Serviços Gerais": "Serviços Gerais",
};

/** Maps legacy aliases to the canonical name; other values pass through unchanged. */
export function normalizeTipoControle(tipo) {
  if (typeof tipo !== "string") return "";
  return TIPO_ALIASES[tipo] ?? tipo;
}

/** Catalog section for a control type (aliases accepted), or "" when unknown. */
export function secaoDoTipo(tipo) {
  return SECAO_POR_TIPO[normalizeTipoControle(tipo)] ?? "";
}

export const isCarregamento = (tipo) => normalizeTipoControle(tipo) === CARREGAMENTO;
export const isFumigacao = (tipo) => normalizeTipoControle(tipo) === FUMIGACAO;

/** Fumigação and Carregamento carry lots. */
export const tipoUsaLotes = (tipo) => isFumigacao(tipo) || isCarregamento(tipo);
