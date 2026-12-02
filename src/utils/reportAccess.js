/** Lista vazia = acesso a todos os tipos. */
export function usuarioPodeVerTipo(tiposControle, tipoControle) {
  const liberados = Array.isArray(tiposControle)
    ? tiposControle.map((item) => String(item || "").trim()).filter(Boolean)
    : [];
  if (!liberados.length) return true;
  return liberados.includes(tipoControle);
}

export function filtrarPastasPorTipos(folders, tiposControle) {
  const liberados = Array.isArray(tiposControle)
    ? tiposControle.map((item) => String(item || "").trim()).filter(Boolean)
    : [];
  if (!liberados.length) return folders;
  return folders.filter((folder) => liberados.includes(folder.tipoControle));
}

export const CHAVE_AERACAO = "Aeração";
export const CHAVE_DATA_AERACAO = "Data da aeração";

export function relatorioEstaAerado(dados) {
  const valor = dados?.[CHAVE_AERACAO];
  if (valor == null) return false;
  const texto = String(valor).trim().toLocaleLowerCase("pt-BR");
  return texto === "sim" || texto === "aerado" || texto === "true";
}

export function resolverDataAeracao(data) {
  if (data instanceof Date) {
    return Number.isNaN(data.getTime()) ? null : data;
  }
  if (typeof data === "string" && data.trim()) {
    const parsed = new Date(data);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date();
}

export function montarDadosAeracao(dadosAtuais, data) {
  const resolvida = resolverDataAeracao(data);
  if (!resolvida) {
    throw new Error("Informe uma data válida para a aeração.");
  }
  return {
    ...(dadosAtuais || {}),
    [CHAVE_AERACAO]: "Sim",
    [CHAVE_DATA_AERACAO]: resolvida.toISOString(),
  };
}
