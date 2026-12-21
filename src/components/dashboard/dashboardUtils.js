import { CARREGAMENTO, normalizeTipoControle } from "../../domain/relatorio";
import { formatDateOnly } from "../../utils/formatters";
import { filtrarPastasPorTipos } from "../../utils/reportAccess";

export const PAGE_SIZE = 20;
export const OVERVIEW_LIMIT = 40;
export const LATEST_LIMIT = 9;
export const DEFAULT_TIPO = "Relatório de controle";

export const VIEWS = { folders: "folders", days: "days", weeks: "weeks", all: "all" };

const plural = (total, singular, pluralForm = `${singular}s`) => (total !== 1 ? pluralForm : singular);

/** "3 registros" / "1 registro". */
export const countLabel = (total) => `${total} ${plural(total, "registro")}`;

export const tipoLabel = (tipo) => normalizeTipoControle(tipo || DEFAULT_TIPO) || DEFAULT_TIPO;

const dateTime = (value) => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

/** Newest `dataTratamento` first (invalid dates last). */
export const sortRecent = (reports = []) =>
  [...reports].sort((a, b) => dateTime(b.dataTratamento) - dateTime(a.dataTratamento));

/** First photo of the most recent report of each control type. */
export const coversFromReports = (reports = []) =>
  sortRecent(reports).reduce((covers, report) => {
    const tipoControle = tipoLabel(report.tipoControle);
    const url = report.fotos?.[0]?.url || "";
    if (url && !covers.has(tipoControle)) covers.set(tipoControle, url);
    return covers;
  }, new Map());

/** Folder list built client-side from reports (fallback when `/pastas` is unavailable). */
export const buildControlFolders = (reports = []) => [
  ...sortRecent(reports).reduce((folders, report) => {
    const tipoControle = tipoLabel(report.tipoControle);
    const current = folders.get(tipoControle) || {
      tipoControle,
      total: 0,
      latestDate: report.dataTratamento,
      cover: report.fotos?.[0]?.url || "",
    };
    current.total += 1;
    if (!current.cover && report.fotos?.[0]?.url) current.cover = report.fotos[0].url;
    if (dateTime(report.dataTratamento) > dateTime(current.latestDate)) {
      current.latestDate = report.dataTratamento;
    }
    folders.set(tipoControle, current);
    return folders;
  }, new Map()).values(),
];

/**
 * Folders shown in "Por tipo", filtered by the user's allowed types.
 * Uses the `/pastas` aggregate when it is an array; an empty aggregate with
 * reports around, or a missing aggregate, falls back to building folders from
 * `fallbackItems` (or `latest`). Covers missing from the aggregate come from `latest`.
 * @param {{ pastas?: object[]|null, latest?: object[], fallbackItems?: object[], tiposControle?: string[] }} input
 */
export function buildOverviewFolders({ pastas, latest = [], fallbackItems, tiposControle }) {
  let folders;
  if (Array.isArray(pastas)) {
    folders = pastas.length || !latest.length ? pastas : buildControlFolders(latest);
  } else {
    folders = buildControlFolders(fallbackItems || latest);
  }
  if (!folders.length) folders = buildControlFolders(latest);
  const covers = coversFromReports(latest);
  return filtrarPastasPorTipos(
    folders.map((folder) => ({ ...folder, cover: folder.cover || covers.get(folder.tipoControle) || "" })),
    tiposControle,
  );
}

/** Record count for the overview header. */
export function overviewTotal({ pastas, latestResponse, fallbackResponse }) {
  const latest = latestResponse?.itens || [];
  if (Array.isArray(pastas)) {
    const totalPastas = pastas.reduce((sum, pasta) => sum + (Number(pasta.total) || 0), 0);
    return totalPastas || latestResponse?.paginacao?.total || latest.length;
  }
  return fallbackResponse?.paginacao?.total ?? (fallbackResponse?.itens?.length || latest.length);
}

/** Paginacao with the legacy defaults when the API omits it. */
export function paginacaoOf(response, pagina, limite) {
  const itens = response?.itens || [];
  return response?.paginacao || {
    pagina,
    limite,
    total: itens.length,
    totalPaginas: 1,
    temProximaPagina: false,
    temPaginaAnterior: pagina > 1,
  };
}

/** One-line summary shown in report cards. */
export function resumoRelatorio(item) {
  const lotesQuantidades = Array.isArray(item.lotesQuantidades)
    ? item.lotesQuantidades.filter((linha) => linha?.lote || linha?.quantidade)
    : [];
  if (lotesQuantidades.length) {
    return lotesQuantidades.map((linha) => `${linha.lote || "-"}: ${linha.quantidade || "-"}`).join(" | ");
  }
  return item.cliente || item.produto || item.quantidade || item.placaVeiculo
    || item.unidadeCliente || item.areaSetor || "Sem unidade informada";
}

/** "carregamento(s)" for Carregamento, "relatório(s)" otherwise. */
export const dailyUnit = (tipoControle, total) => {
  const base = tipoControle === CARREGAMENTO ? "carregamento" : "relatório";
  return `${base}${total !== 1 ? "s" : ""}`;
};

export const weeklyUnit = (total) => `relatório${total !== 1 ? "s" : ""}`;

export const slugCliente = (valor) =>
  String(valor || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "cliente";

const calendarDateLabel = (value) => {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDateOnly(`${raw}T12:00:00`);
  return formatDateOnly(value);
};

/** "01/12/2026 – 07/12/2026", a single date when equal, "Sem data" when empty. */
export const weekRangeLabel = (inicio, fim) => {
  const start = calendarDateLabel(inicio);
  const end = calendarDateLabel(fim);
  if (!start && !end) return "Sem data";
  if (start === end) return start;
  return `${start} – ${end}`;
};

/**
 * Flattens week → empresa → cliente → tipo into client buckets for one service type
 * (same shape as a day group, so DailyGroup / ClientSelector can be reused).
 */
export function buildWeeklyGroups(semanas = [], tipoControle) {
  const alvo = tipoLabel(tipoControle);
  return (semanas || []).flatMap((semana) => {
    const clientesMap = new Map();
    for (const empresa of semana?.empresas || []) {
      for (const cliente of empresa.clientes || []) {
        const nome = String(cliente.cliente || "").trim() || "Sem cliente";
        for (const tipo of cliente.tipos || []) {
          if (tipoLabel(tipo.tipoControle) !== alvo) continue;
          const atual = clientesMap.get(nome) || { chave: nome, label: nome, total: 0, itens: [] };
          for (const item of tipo.itens || []) {
            if (!item?.id || atual.itens.some((existente) => existente.id === item.id)) continue;
            atual.itens.push({ id: item.id, numeroOs: item.numeroOs || "" });
          }
          atual.total = atual.itens.length;
          clientesMap.set(nome, atual);
        }
      }
    }
    const clientes = [...clientesMap.values()].sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
    if (!clientes.length) return [];
    return [{
      key: semana.weekKey,
      weekKey: semana.weekKey,
      label: weekRangeLabel(semana.inicio, semana.fim),
      inicio: semana.inicio || "",
      fim: semana.fim || "",
      tipoControle: alvo,
      totalReports: clientes.reduce((sum, cliente) => sum + cliente.itens.length, 0),
      clientes,
    }];
  });
}

/** Flattens week → empresa → cliente → tipo into week → tipo (totals + unique O.S.). */
export function consolidateWeekTipos(semana) {
  const mapa = new Map();
  for (const empresa of semana?.empresas || []) {
    for (const cliente of empresa.clientes || []) {
      for (const tipo of cliente.tipos || []) {
        const tipoControle = tipoLabel(tipo.tipoControle);
        const atual = mapa.get(tipoControle) || { tipoControle, total: 0, itens: [] };
        atual.total += Number(tipo.total) || 0;
        for (const item of tipo.itens || []) {
          if (!item?.id || atual.itens.some((existente) => existente.id === item.id)) continue;
          atual.itens.push({ id: item.id, numeroOs: item.numeroOs || "" });
        }
        mapa.set(tipoControle, atual);
      }
    }
  }
  return [...mapa.values()]
    .map((tipo) => ({
      ...tipo,
      itens: [...tipo.itens].sort((a, b) => (a.numeroOs || a.id).localeCompare(b.numeroOs || b.id, "pt-BR")),
    }))
    .sort((a, b) => b.total - a.total || a.tipoControle.localeCompare(b.tipoControle, "pt-BR"));
}

export const weeklyTotal = (groupsOrSemanas = []) => groupsOrSemanas.reduce(
  (sum, item) => sum + (Number(item.totalReports ?? item.total) || 0),
  0,
);

/** Maps the `/diarios` response into day groups with consolidated client buckets. */
export function buildDailyGroups(dias = [], tipoControle) {
  return dias.map((dia) => {
    const clientes = (dia.clientes || []).map((cliente) => ({
      chave: cliente.cliente,
      label: cliente.cliente,
      total: cliente.total,
      itens: cliente.itens || [],
    }));
    return {
      key: dia.dayKey || dia.weekKey,
      weekKey: dia.weekKey || `dia:${dia.dayKey}`,
      label: dia.label,
      inicio: dia.inicio || "",
      fim: dia.fim || "",
      tipoControle,
      totalReports: clientes.reduce((sum, cliente) => sum + cliente.itens.length, 0),
      clientes,
    };
  });
}

export function dailyTotal(response) {
  const dias = Array.isArray(response?.dias) ? response.dias : [];
  return Number(response?.total) || dias.reduce((sum, dia) => sum + (Number(dia.total) || 0), 0);
}

/** Pills options for the daily type picker; keeps the selected type even when it has no folder. */
export function dailyTipoOptions(folders, dailyTipo) {
  const list = folders.some((folder) => folder.tipoControle === dailyTipo)
    ? folders
    : [{ tipoControle: dailyTipo, total: null }, ...folders];
  return list.map((folder) => ({
    value: folder.tipoControle,
    label: folder.tipoControle,
    count: folder.total ?? undefined,
    tooltip: folder.total == null
      ? `Ver ${folder.tipoControle} agrupado por dia`
      : `${folder.total} ${dailyUnit(folder.tipoControle, folder.total)} de ${folder.tipoControle} no filtro atual`,
  }));
}

/** Keeps only selected client keys that still exist in the group. */
export const pruneSelection = (selected = [], clientes = []) => {
  const validas = new Set(clientes.map((bucket) => bucket.chave));
  return [...new Set(selected)].filter((chave) => validas.has(chave));
};

export const whatsappLink = (mensagem) => `https://wa.me/?text=${encodeURIComponent(mensagem)}`;

/**
 * Package key rules: one client uses the day key; several clients get
 * `${weekKey}:sel:${slug1+slug2}` (sorted pt-BR) and an empty `cliente`.
 */
export function dailyPackageKey(group, clientesSelecionados) {
  const unicos = [...new Set(clientesSelecionados)].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const weekKey = unicos.length === 1 ? group.weekKey : `${group.weekKey}:sel:${unicos.map(slugCliente).join("+")}`;
  return { unicos, weekKey, cliente: unicos.length === 1 ? unicos[0] : "" };
}

/** Share descriptor for a day + selected clients (consumed by `usePackageShare`). */
export function buildDailyShare(group, clientesSelecionados, tipoControle) {
  const { unicos, weekKey, cliente } = dailyPackageKey(group, clientesSelecionados);
  const relatorioIds = group.clientes
    .filter((bucket) => clientesSelecionados.includes(bucket.chave))
    .flatMap((bucket) => bucket.itens)
    .filter((item) => item?.id)
    .map((item) => item.id);
  const titulo = unicos.length === 1 ? `${tipoControle} — ${unicos[0]}` : `${tipoControle} — ${unicos.length} clientes`;
  const periodo = group.label;
  const multi = unicos.length > 1;
  return {
    key: `${group.weekKey}::sel`,
    relatorioIds,
    emptyError: `Selecione ao menos um cliente com ${dailyUnit(tipoControle, 1)}.`,
    shareParams: { weekKey, inicio: group.inicio || "", fim: group.fim || "", tipoControle, cliente, relatorioIds },
    revokeParams: { weekKey, tipoControle, cliente },
    unit: (total) => dailyUnit(tipoControle, total),
    messages: (url, total) => ({
      texto: [
        `${titulo} — Bio Safe Pest`,
        `Dia: ${periodo}`,
        multi ? `Clientes: ${unicos.join(", ")}` : "",
        `Total: ${total} ${dailyUnit(tipoControle, total)}`,
        "",
        `Pacote: ${url}`,
      ].filter(Boolean).join("\n"),
      whatsapp: [
        `*${titulo} — Bio Safe Pest*`,
        "",
        `*Dia:* ${periodo}`,
        multi ? `*Clientes:* ${unicos.join(", ")}` : "",
        `*Total:* ${total} ${dailyUnit(tipoControle, total)}`,
        "",
        `*Pacote completo:* ${url}`,
      ].filter(Boolean).join("\n"),
    }),
  };
}

/** Share descriptor for a week + selected clients (same package rules as daily). */
export function buildWeeklyShare(group, clientesSelecionados, tipoControle) {
  return buildPeriodShare(group, clientesSelecionados, tipoControle, "Semana");
}

/**
 * Merges daily groups into one client list for the "Todos" view.
 * Returns `null` when there are no days. Reports without a client stay under "Sem cliente".
 * @param {object[]} [dias]
 * @param {string} tipoControle
 * @param {{ dataInicio?: string, dataFim?: string }} [periodo] - custom range (YYYY-MM-DD); when set, drives label/weekKey/inicio/fim
 */
export function buildAllGroup(dias = [], tipoControle, periodo = {}) {
  const daily = buildDailyGroups(dias, tipoControle);
  if (!daily.length) return null;

  const porCliente = new Map();
  const datas = [];
  for (const dia of daily) {
    if (dia.inicio) datas.push(dia.inicio);
    if (dia.fim) datas.push(dia.fim);
    for (const bucket of dia.clientes) {
      const atual = porCliente.get(bucket.chave) || {
        chave: bucket.chave,
        label: bucket.label,
        total: 0,
        itens: [],
      };
      const ids = new Set(atual.itens.map((item) => item.id));
      for (const item of bucket.itens || []) {
        if (!item?.id || ids.has(item.id)) continue;
        ids.add(item.id);
        atual.itens.push(item);
      }
      atual.total = atual.itens.length;
      porCliente.set(bucket.chave, atual);
    }
  }

  const clientes = [...porCliente.values()].sort((a, b) => a.chave.localeCompare(b.chave, "pt-BR"));
  const datasValidas = datas.filter((d) => d && d !== "sem-data").sort();
  const dataInicio = String(periodo.dataInicio || "").trim();
  const dataFim = String(periodo.dataFim || "").trim();
  const temPeriodo = Boolean(dataInicio || dataFim);
  const inicio = temPeriodo ? dataInicio : (datasValidas[0] || "");
  const fim = temPeriodo ? (dataFim || dataInicio) : (datasValidas[datasValidas.length - 1] || "");
  const weekKey = temPeriodo
    ? `todos:${slugCliente(tipoControle)}:${inicio || "x"}_${fim || "x"}`
    : `todos:${slugCliente(tipoControle)}`;

  return {
    key: weekKey,
    weekKey,
    label: temPeriodo ? weekRangeLabel(inicio, fim) : "Todos os registros",
    inicio,
    fim,
    tipoControle,
    totalReports: clientes.reduce((sum, bucket) => sum + bucket.itens.length, 0),
    clientes,
  };
}

const reportIdsOfBucket = (bucket) => (bucket?.itens || []).map((item) => item?.id).filter(Boolean);

/** Every report id in the client buckets, in display order. */
export const reportIdsOf = (clientes = []) => clientes.flatMap(reportIdsOfBucket);

/** Keeps only selected report ids that still exist in the buckets. */
export const pruneReportSelection = (selected = [], clientes = []) => {
  const validos = new Set(reportIdsOf(clientes));
  return [...new Set(selected)].filter((id) => validos.has(id));
};

/**
 * Short stable fingerprint of a set of ids (order independent): two 32-bit mixes in base 36.
 * Used in the package key so the same selection always maps to the same link.
 */
export function hashIds(ids = []) {
  const texto = [...new Set(ids)].sort().join("|");
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i += 1) {
    const code = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

/** Label of a set of control types ("A + B"); a single type keeps its own name. */
export const tiposLabel = (tipos = []) => tipos.join(" + ");

/**
 * Merges the daily responses of several types into one `dias` list for `buildAllGroup`.
 * With more than one type every item carries its `tipoControle` (shown in the selector).
 * @param {Array<{ dias?: object[] } | undefined>} respostas - `respostas[i]` belongs to `tipos[i]`
 * @param {string[]} tipos
 */
export function mergeDiasDeTipos(respostas = [], tipos = []) {
  const diasDe = (resposta) => (Array.isArray(resposta?.dias) ? resposta.dias : []);
  if (tipos.length <= 1) return diasDe(respostas[0]);
  return respostas.flatMap((resposta, index) => diasDe(resposta).map((dia) => ({
    ...dia,
    clientes: (dia.clientes || []).map((cliente) => ({
      ...cliente,
      itens: (cliente.itens || []).map((item) => ({ ...item, tipoControle: tipos[index] })),
    })),
  })));
}

/**
 * Share descriptor for the consolidated "Todos" package, from selected report ids.
 * A selection made of whole clients keeps the client-based key (so links created that
 * way can still be revoked); any partial selection gets a key derived from the ids.
 * @param {ReturnType<typeof buildAllGroup>} group
 * @param {string[]} reportIdsSelecionados
 * @param {string} tipoControle - type, or `tiposLabel(tipos)` for several
 * @param {string[]} [tipos] - with more than one type the package is filtered by this list
 */
export function buildAllShare(group, reportIdsSelecionados, tipoControle, tipos = []) {
  const share = buildAllShareBase(group, reportIdsSelecionados, tipoControle);
  if (tipos.length <= 1) return share;
  return { ...share, shareParams: { ...share.shareParams, tiposControle: tipos } };
}

function buildAllShareBase(group, reportIdsSelecionados, tipoControle) {
  const marcados = new Set(reportIdsSelecionados);
  const completos = group.clientes.filter((bucket) => {
    const ids = reportIdsOfBucket(bucket);
    return ids.length > 0 && ids.every((id) => marcados.has(id));
  });
  const idsCompletos = new Set(completos.flatMap(reportIdsOfBucket));
  const soClientesInteiros = [...marcados].every((id) => idsCompletos.has(id));
  if (!marcados.size || soClientesInteiros) {
    return buildPeriodShare(group, completos.map((bucket) => bucket.chave), tipoControle, "Todos");
  }
  return buildReportsShare(group, marcados, tipoControle, "Todos");
}

const CLIENTES_NA_MENSAGEM = 6;

function buildReportsShare(group, marcados, tipoControle, periodoLabel) {
  const relatorioIds = reportIdsOf(group.clientes).filter((id) => marcados.has(id));
  const weekKey = `${group.weekKey}:ids:${relatorioIds.length}-${hashIds(relatorioIds)}`;
  const nomes = group.clientes
    .filter((bucket) => reportIdsOfBucket(bucket).some((id) => marcados.has(id)))
    .map((bucket) => bucket.label);
  const quantidade = (total) => `${total} ${dailyUnit(tipoControle, total)}`;
  const selecionados = (total) => `${quantidade(total)} selecionado${total !== 1 ? "s" : ""}`;
  const periodo = group.label;
  return {
    key: `${group.weekKey}::sel`,
    relatorioIds,
    emptyError: `Selecione ao menos um ${dailyUnit(tipoControle, 1)}.`,
    shareParams: { weekKey, inicio: group.inicio || "", fim: group.fim || "", tipoControle, cliente: "", relatorioIds },
    revokeParams: { weekKey, tipoControle, cliente: "" },
    unit: (total) => dailyUnit(tipoControle, total),
    messages: (url, total) => {
      const titulo = `${tipoControle} — ${selecionados(relatorioIds.length)}`;
      const clientesLinha = nomes.length <= CLIENTES_NA_MENSAGEM
        ? `Clientes: ${nomes.join(", ")}`
        : `Clientes: ${nomes.length}`;
      return {
        texto: [
          `${titulo} — Bio Safe Pest`,
          `${periodoLabel}: ${periodo}`,
          clientesLinha,
          `Total: ${quantidade(total)}`,
          "",
          `Pacote: ${url}`,
        ].filter(Boolean).join("\n"),
        whatsapp: [
          `*${titulo} — Bio Safe Pest*`,
          "",
          `*${periodoLabel}:* ${periodo}`,
          `*${clientesLinha.replace(":", ":*")}`,
          `*Total:* ${quantidade(total)}`,
          "",
          `*Pacote completo:* ${url}`,
        ].filter(Boolean).join("\n"),
      };
    },
  };
}

function buildPeriodShare(group, clientesSelecionados, tipoControle, periodoLabel) {
  const { unicos, weekKey, cliente } = dailyPackageKey(group, clientesSelecionados);
  const relatorioIds = group.clientes
    .filter((bucket) => clientesSelecionados.includes(bucket.chave))
    .flatMap((bucket) => bucket.itens)
    .filter((item) => item?.id)
    .map((item) => item.id);
  const titulo = unicos.length === 1 ? `${tipoControle} — ${unicos[0]}` : `${tipoControle} — ${unicos.length} clientes`;
  const periodo = group.label;
  const multi = unicos.length > 1;
  return {
    key: `${group.weekKey}::sel`,
    relatorioIds,
    emptyError: `Selecione ao menos um cliente com ${dailyUnit(tipoControle, 1)}.`,
    shareParams: { weekKey, inicio: group.inicio || "", fim: group.fim || "", tipoControle, cliente, relatorioIds },
    revokeParams: { weekKey, tipoControle, cliente },
    unit: (total) => dailyUnit(tipoControle, total),
    messages: (url, total) => ({
      texto: [
        `${titulo} — Bio Safe Pest`,
        `${periodoLabel}: ${periodo}`,
        multi ? `Clientes: ${unicos.join(", ")}` : "",
        `Total: ${total} ${dailyUnit(tipoControle, total)}`,
        "",
        `Pacote: ${url}`,
      ].filter(Boolean).join("\n"),
      whatsapp: [
        `*${titulo} — Bio Safe Pest*`,
        "",
        `*${periodoLabel}:* ${periodo}`,
        multi ? `*Clientes:* ${unicos.join(", ")}` : "",
        `*Total:* ${total} ${dailyUnit(tipoControle, total)}`,
        "",
        `*Pacote completo:* ${url}`,
      ].filter(Boolean).join("\n"),
    }),
  };
}

export const SHARE_TEXT = {
  generating: "Gerando link do pacote…",
  revoking: "Revogando pacote…",
  revoked: "Pacote revogado. O link público deixou de funcionar.",
  popupBlocked: "Pacote pronto. Clique para abrir o WhatsApp.",
  failed: "Não foi possível compartilhar o pacote.",
  copied: (total, unit) => `Link do pacote (${total} ${unit}) copiado.`,
  sent: (total, unit) => `Pacote com ${total} ${unit} enviado ao WhatsApp.`,
};
