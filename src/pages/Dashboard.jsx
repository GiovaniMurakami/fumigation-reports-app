import { useEffect, useState } from "react";
import { useRefetchOnFocus } from "../hooks/useRefetchOnFocus";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { AppleIcon } from "../components/AppleIcon";
import { DateInput } from "../components/DateInput";
import { Layout } from "../components/Layout";
import {
  DailySkeletonList,
  FolderSkeletonGrid,
  ReportSkeletonGrid,
  WeeklySkeletonList,
} from "../components/Skeleton";
import { formatDate, formatDateOnly } from "../utils/formatters";
import { filtrarPastasPorTipos } from "../utils/reportAccess";

const PAGE_SIZE = 20;
const OVERVIEW_LIMIT = 40;
const DAILY_LIMIT = 100;

const normalizeControlName = (value) =>
  value === "Arm. Feromônio - Epdópterus"
    ? "Arm. Feromônio - Lepidópteros"
    : value;

const dateTime = (value) => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const sortRecent = (reports) =>
  [...reports].sort((a, b) => dateTime(b.dataTratamento) - dateTime(a.dataTratamento));

const coversFromReports = (reports) =>
  sortRecent(reports).reduce((covers, report) => {
    const tipoControle = normalizeControlName(report.tipoControle || "Relatório de controle");
    const url = report.fotos?.[0]?.url || "";
    if (url && !covers.has(tipoControle)) covers.set(tipoControle, url);
    return covers;
  }, new Map());

const buildControlFolders = (reports) =>
  sortRecent(reports).reduce((folders, report) => {
    const tipoControle = normalizeControlName(report.tipoControle || "Relatório de controle");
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
  }, new Map());

const dayLabel = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sem data";
  return formatDateOnly(value);
};

const dayKeySp = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "sem-data";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
};

const clienteLabel = (item) => String(item?.cliente || "").trim() || "Sem cliente";

const consolidateDailyBuckets = (reports, mode) => {
  const mapa = new Map();
  for (const report of reports) {
    const chave = mode === "cliente"
      ? clienteLabel(report)
      : normalizeControlName(report.tipoControle || "Relatório de controle");
    const atual = mapa.get(chave) || {
      chave,
      label: chave,
      total: 0,
      itens: [],
    };
    atual.total += 1;
    if (!atual.itens.some((existente) => existente.id === report.id)) {
      atual.itens.push(report);
    }
    mapa.set(chave, atual);
  }
  return [...mapa.values()]
    .map((bucket) => ({
      ...bucket,
      itens: sortRecent(bucket.itens),
    }))
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label, "pt-BR"));
};

const buildDailyGroups = (reports) =>
  sortRecent(reports).reduce((groups, report) => {
    const key = dayKeySp(report.dataTratamento);
    const label = dayLabel(report.dataTratamento);
    const current = groups.get(key) || {
      key,
      weekKey: `dia:${key}`,
      label,
      date: report.dataTratamento,
      inicio: key === "sem-data" ? "" : key,
      fim: key === "sem-data" ? "" : key,
      reports: [],
    };
    current.reports.push(report);
    groups.set(key, current);
    return groups;
  }, new Map());

const calendarDateLabel = (value) => {
  const raw = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return formatDateOnly(`${raw}T12:00:00`);
  }
  return formatDateOnly(value);
};

const weekRangeLabel = (inicio, fim) => {
  const start = calendarDateLabel(inicio);
  const end = calendarDateLabel(fim);
  if (!start && !end) return "Sem data";
  if (start === end) return start;
  return `${start} – ${end}`;
};

/** Achata semana → empresa → cliente → tipo em semana → tipo (totais + O.S.). */
const consolidateWeekTipos = (semana) => {
  const mapa = new Map();
  for (const empresa of semana.empresas || []) {
    for (const cliente of empresa.clientes || []) {
      for (const tipo of cliente.tipos || []) {
        const tipoControle = normalizeControlName(tipo.tipoControle || "Relatório de controle");
        const atual = mapa.get(tipoControle) || {
          tipoControle,
          total: 0,
          itens: [],
        };
        atual.total += Number(tipo.total) || 0;
        for (const item of tipo.itens || []) {
          if (!item?.id || atual.itens.some((existente) => existente.id === item.id)) continue;
          atual.itens.push({
            id: item.id,
            numeroOs: item.numeroOs || "",
          });
        }
        mapa.set(tipoControle, atual);
      }
    }
  }
  return [...mapa.values()]
    .map((tipo) => ({
      ...tipo,
      itens: [...tipo.itens].sort((a, b) =>
        (a.numeroOs || a.id).localeCompare(b.numeroOs || b.id, "pt-BR"),
      ),
    }))
    .sort((a, b) => b.total - a.total || a.tipoControle.localeCompare(b.tipoControle, "pt-BR"));
};

const resumoRelatorio = (item) => {
  const lotesQuantidades = Array.isArray(item.lotesQuantidades)
    ? item.lotesQuantidades.filter((linha) => linha?.lote || linha?.quantidade)
    : [];
  if (lotesQuantidades.length) {
    return lotesQuantidades
      .map((linha) => `${linha.lote || "-"}: ${linha.quantidade || "-"}`)
      .join(" | ");
  }
  return (
    item.cliente ||
    item.produto ||
    item.quantidade ||
    item.placaVeiculo ||
    item.unidadeCliente ||
    item.areaSetor ||
    "Sem unidade informada"
  );
};

const reportTagText = (item) =>
  [
    item.numeroOs || item.lotes?.[0],
    normalizeControlName(item.tipoControle),
    item.cliente || item.empresa,
  ]
    .filter(Boolean)
    .join(" • ") || "Relatório de controle";

function ReportCard({ item, onOpen }) {
  return (
    <article
      className="report-card"
      onClick={onOpen}
      tabIndex={0}
      role="link"
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onOpen();
      }}
    >
      {item.fotos?.[0]?.url ? (
        <img src={item.fotos[0].url} alt="Evidência do serviço" />
      ) : (
        <div className="report-placeholder">
          <AppleIcon name="document" size={28} />
          <span>BioSafe Pest</span>
        </div>
      )}
      <div>
        <div className="lot-list">
          <span className="lot">
            {item.numeroOs || item.lotes?.[0]}
          </span>
          {item.empresa && (
            <span className="lot alt">{item.empresa}</span>
          )}
        </div>
        <h3>{normalizeControlName(item.tipoControle) || "Relatório de controle"}</h3>
        <p>{resumoRelatorio(item)}</p>
        <footer>
          <span>{formatDate(item.dataTratamento)}</span>
          <b>Ver relatório →</b>
        </footer>
      </div>
    </article>
  );
}

export function Dashboard() {
  const { auth } = useAuth();
  const [items, setItems] = useState([]);
  const [folders, setFolders] = useState([]);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [dataOs, setDataOs] = useState("");
  const [appliedDataOs, setAppliedDataOs] = useState("");
  const [selectedControl, setSelectedControl] = useState("");
  const [viewMode, setViewMode] = useState("folders");
  const [latestItems, setLatestItems] = useState([]);
  const [semanas, setSemanas] = useState([]);
  const [expandedWeeks, setExpandedWeeks] = useState(() => new Set());
  const [expandedWeekTipos, setExpandedWeekTipos] = useState(() => new Set());
  const [expandedDays, setExpandedDays] = useState(() => new Set());
  const [expandedDailyBuckets, setExpandedDailyBuckets] = useState(() => new Set());
  const [sharingTipoKey, setSharingTipoKey] = useState("");
  const [shareNotice, setShareNotice] = useState("");
  const [whatsappPendingUrl, setWhatsappPendingUrl] = useState("");
  const [pagination, setPagination] = useState({
    pagina: 1,
    limite: OVERVIEW_LIMIT,
    total: 0,
    totalPaginas: 0,
    temProximaPagina: false,
    temPaginaAnterior: false,
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const applyListResponse = (response, pagina, limite) => {
    const itens = response.itens || [];
    setItems(itens);
    setPagination(response.paginacao || {
      pagina,
      limite,
      total: itens.length,
      totalPaginas: 1,
      temProximaPagina: false,
      temPaginaAnterior: pagina > 1,
    });
    return itens;
  };
  const fetchPastas = async (lote, dataOsFiltro) => {
    try {
      const response = await api.listarPastas({ lote, dataOs: dataOsFiltro });
      return Array.isArray(response.pastas) ? response.pastas : null;
    } catch {
      return null;
    }
  };
  const applyPastas = (pastas, reports = []) => {
    if (Array.isArray(pastas) && pastas.length) {
      setFolders(pastas);
      return;
    }
    if (Array.isArray(pastas) && pastas.length === 0 && !reports.length) {
      setFolders([]);
      return;
    }
    // Fallback: monta pastas a partir da lista se a API falhar ou vier vazia indevidamente.
    setFolders([...buildControlFolders(reports).values()]);
  };
  const load = async (
    lote = appliedQuery,
    pagina = 1,
    dataOsFiltro = appliedDataOs,
    tipoControle = selectedControl,
    limite = tipoControle ? PAGE_SIZE : OVERVIEW_LIMIT,
  ) => {
    setLoading(true);
    try {
      const response = await api.listar({
        lote,
        dataOs: dataOsFiltro,
        tipoControle,
        pagina,
        limite,
      });
      applyListResponse(response, pagina, limite);
    } finally {
      setLoading(false);
    }
  };
  const loadOverview = async (lote = appliedQuery, dataOsFiltro = appliedDataOs) => {
    setLoading(true);
    try {
      const [pastas, latestResponse] = await Promise.all([
        fetchPastas(lote, dataOsFiltro),
        api.listar({
          lote,
          dataOs: dataOsFiltro,
          ordenar: "criados",
          pagina: 1,
          limite: 9,
        }),
      ]);
      const latest = latestResponse.itens || [];
      setLatestItems(latest);
      setItems(latest);

      if (Array.isArray(pastas)) {
        applyPastas(pastas, latest);
        const totalPastas = pastas.reduce((sum, pasta) => sum + (Number(pasta.total) || 0), 0);
        setPagination({
          pagina: 1,
          limite: OVERVIEW_LIMIT,
          total: totalPastas || latestResponse.paginacao?.total || latest.length,
          totalPaginas: 1,
          temProximaPagina: false,
          temPaginaAnterior: false,
        });
      } else {
        // Sem aggregate: amostra leve só para montar pastas de fallback.
        const fallback = await api.listar({
          lote,
          dataOs: dataOsFiltro,
          pagina: 1,
          limite: OVERVIEW_LIMIT,
        });
        applyPastas(null, fallback.itens || latest);
        setPagination(fallback.paginacao || {
          pagina: 1,
          limite: OVERVIEW_LIMIT,
          total: fallback.itens?.length || latest.length,
          totalPaginas: 1,
          temProximaPagina: false,
          temPaginaAnterior: false,
        });
      }
    } finally {
      setLoading(false);
    }
  };
  const loadWeeks = async (lote = appliedQuery, dataOsFiltro = appliedDataOs) => {
    setLoading(true);
    try {
      const response = await api.listarSemanais({ lote, dataOs: dataOsFiltro });
      const nextSemanas = Array.isArray(response.semanas) ? response.semanas : [];
      setSemanas(nextSemanas);
      setExpandedWeeks(new Set(nextSemanas.slice(0, 1).map((semana) => semana.weekKey)));
      setExpandedWeekTipos(new Set());
      const total = nextSemanas.reduce((sum, semana) => sum + (Number(semana.total) || 0), 0);
      setPagination({
        pagina: 1,
        limite: OVERVIEW_LIMIT,
        total,
        totalPaginas: 1,
        temProximaPagina: false,
        temPaginaAnterior: false,
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadOverview("", "");
  }, []);

  useRefetchOnFocus(() => {
    if (viewMode === "weeks") {
      void loadWeeks(appliedQuery, appliedDataOs);
      return;
    }
    if (selectedControl) {
      void load(appliedQuery, pagination.pagina || 1, appliedDataOs, selectedControl, PAGE_SIZE);
      return;
    }
    void loadOverview(appliedQuery, appliedDataOs);
  });

  const hasActiveFilters = Boolean(appliedQuery || appliedDataOs || selectedControl);
  const clearFilters = () => {
    setQuery("");
    setDataOs("");
    setAppliedQuery("");
    setAppliedDataOs("");
    setSelectedControl("");
    setViewMode("folders");
    loadOverview("", "");
  };
  const openControlFolder = (tipoControle) => {
    setViewMode("folders");
    setSelectedControl(tipoControle);
    load(appliedQuery, 1, appliedDataOs, tipoControle, PAGE_SIZE);
  };
  const closeControlFolder = () => {
    setSelectedControl("");
    loadOverview(appliedQuery, appliedDataOs);
  };
  const toggleWeek = (weekKey) => {
    setExpandedWeeks((current) => {
      const next = new Set(current);
      if (next.has(weekKey)) next.delete(weekKey);
      else next.add(weekKey);
      return next;
    });
  };
  const toggleWeekTipo = (weekKey, tipoControle) => {
    const key = `${weekKey}::${tipoControle}`;
    setExpandedWeekTipos((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const criarPacoteSemanaTipo = async (semana, tipo) => {
    const itens = Array.isArray(tipo.itens) ? tipo.itens.filter((item) => item?.id) : [];
    if (!itens.length) {
      throw new Error("Nenhum relatório para compartilhar neste tipo.");
    }
    const data = await api.compartilharPacoteSemanal({
      weekKey: semana.weekKey,
      inicio: semana.inicio || "",
      fim: semana.fim || "",
      tipoControle: tipo.tipoControle,
      relatorioIds: itens.map((item) => item.id),
    });
    const periodo = weekRangeLabel(semana.inicio, semana.fim);
    const texto = [
      `${tipo.tipoControle || "Relatório de controle de pragas"} — Bio Safe Pest`,
      `Semana: ${periodo}`,
      `Total: ${data.total || itens.length} relatório${(data.total || itens.length) !== 1 ? "s" : ""}`,
      "",
      `Pacote: ${data.url}`,
    ].join("\n");
    const mensagemWa = [
      `*${tipo.tipoControle || "Relatório de controle de pragas"} — Bio Safe Pest*`,
      "",
      `*Semana:* ${periodo}`,
      `*Total:* ${data.total || itens.length} relatório${(data.total || itens.length) !== 1 ? "s" : ""}`,
      "",
      `*Pacote completo:* ${data.url}`,
    ].join("\n");
    return {
      url: data.url,
      total: data.total || itens.length,
      texto,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(mensagemWa)}`,
    };
  };
  const shareWeekTipo = async (semana, tipo, modo) => {
    const tipoKey = `${semana.weekKey}::${tipo.tipoControle}`;
    setShareNotice(
      modo === "revoke" ? "Revogando pacote…" : "Gerando link do pacote…",
    );
    setWhatsappPendingUrl("");
    setSharingTipoKey(tipoKey);
    try {
      if (modo === "revoke") {
        await api.revogarPacoteSemanal({
          weekKey: semana.weekKey,
          tipoControle: tipo.tipoControle,
        });
        setShareNotice("Pacote revogado. O link público deixou de funcionar.");
        return;
      }
      const pacote = await criarPacoteSemanaTipo(semana, tipo);
      const qtd = pacote.total;
      const plural = qtd !== 1;
      if (modo === "copy") {
        await navigator.clipboard?.writeText(pacote.texto);
        setShareNotice(`Link do pacote (${qtd} relatório${plural ? "s" : ""}) copiado.`);
        return;
      }
      const opened = window.open(pacote.whatsappUrl, "_blank", "noopener,noreferrer");
      if (!opened) {
        setWhatsappPendingUrl(pacote.whatsappUrl);
        setShareNotice("Pacote pronto. Clique para abrir o WhatsApp.");
      } else {
        setShareNotice(`Pacote com ${qtd} relatório${plural ? "s" : ""} enviado ao WhatsApp.`);
      }
    } catch (e) {
      setWhatsappPendingUrl("");
      setShareNotice(e.message || "Não foi possível compartilhar o pacote.");
    } finally {
      setSharingTipoKey("");
    }
  };
  const toggleDay = (dayKey) => {
    setExpandedDays((current) => {
      const next = new Set(current);
      if (next.has(dayKey)) next.delete(dayKey);
      else next.add(dayKey);
      return next;
    });
  };
  const toggleDailyBucket = (bucketKey) => {
    setExpandedDailyBuckets((current) => {
      const next = new Set(current);
      if (next.has(bucketKey)) next.delete(bucketKey);
      else next.add(bucketKey);
      return next;
    });
  };
  const criarPacoteDia = async (grupo, bucket, mode) => {
    const itens = Array.isArray(bucket.itens) ? bucket.itens.filter((item) => item?.id) : [];
    if (!itens.length) {
      throw new Error("Nenhum relatório para compartilhar neste grupo.");
    }
    const tipoControle = mode === "tipo" ? bucket.chave : "";
    const cliente = mode === "cliente" ? bucket.chave : "";
    const data = await api.compartilharPacoteSemanal({
      weekKey: grupo.weekKey,
      inicio: grupo.inicio || "",
      fim: grupo.fim || "",
      tipoControle,
      cliente,
      relatorioIds: itens.map((item) => item.id),
    });
    const titulo = mode === "cliente"
      ? `Cliente: ${bucket.label}`
      : (bucket.label || "Relatório de controle de pragas");
    const periodo = grupo.label;
    const texto = [
      `${titulo} — Bio Safe Pest`,
      `Dia: ${periodo}`,
      `Total: ${data.total || itens.length} relatório${(data.total || itens.length) !== 1 ? "s" : ""}`,
      "",
      `Pacote: ${data.url}`,
    ].join("\n");
    const mensagemWa = [
      `*${titulo} — Bio Safe Pest*`,
      "",
      `*Dia:* ${periodo}`,
      `*Total:* ${data.total || itens.length} relatório${(data.total || itens.length) !== 1 ? "s" : ""}`,
      "",
      `*Pacote completo:* ${data.url}`,
    ].join("\n");
    return {
      url: data.url,
      total: data.total || itens.length,
      texto,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(mensagemWa)}`,
      tipoControle,
      cliente,
    };
  };
  const shareDayBucket = async (grupo, bucket, mode, acao) => {
    const shareKey = `${grupo.weekKey}::${mode}::${bucket.chave}`;
    setShareNotice(acao === "revoke" ? "Revogando pacote…" : "Gerando link do pacote…");
    setWhatsappPendingUrl("");
    setSharingTipoKey(shareKey);
    try {
      if (acao === "revoke") {
        await api.revogarPacoteSemanal({
          weekKey: grupo.weekKey,
          tipoControle: mode === "tipo" ? bucket.chave : "",
          cliente: mode === "cliente" ? bucket.chave : "",
        });
        setShareNotice("Pacote revogado. O link público deixou de funcionar.");
        return;
      }
      const pacote = await criarPacoteDia(grupo, bucket, mode);
      const qtd = pacote.total;
      const plural = qtd !== 1;
      if (acao === "copy") {
        await navigator.clipboard?.writeText(pacote.texto);
        setShareNotice(`Link do pacote (${qtd} relatório${plural ? "s" : ""}) copiado.`);
        return;
      }
      const opened = window.open(pacote.whatsappUrl, "_blank", "noopener,noreferrer");
      if (!opened) {
        setWhatsappPendingUrl(pacote.whatsappUrl);
        setShareNotice("Pacote pronto. Clique para abrir o WhatsApp.");
      } else {
        setShareNotice(`Pacote com ${qtd} relatório${plural ? "s" : ""} enviado ao WhatsApp.`);
      }
    } catch (e) {
      setWhatsappPendingUrl("");
      setShareNotice(e.message || "Não foi possível compartilhar o pacote.");
    } finally {
      setSharingTipoKey("");
    }
  };
  const switchViewMode = (mode) => {
    setViewMode(mode);
    setSelectedControl("");
    setShareNotice("");
    setWhatsappPendingUrl("");
    if (mode === "folders") {
      loadOverview(appliedQuery, appliedDataOs);
      return;
    }
    if (mode === "weeks") {
      loadWeeks(appliedQuery, appliedDataOs);
      return;
    }
    load(appliedQuery, 1, appliedDataOs, "", DAILY_LIMIT);
  };
  const coverByTipo = coversFromReports(items);
  const controlFolders = filtrarPastasPorTipos(
    (folders.length ? folders : [...buildControlFolders(items).values()]).map((folder) => ({
      ...folder,
      cover: folder.cover || coverByTipo.get(folder.tipoControle) || "",
    })),
    auth?.usuario?.tiposControle,
  );
  const sortedItems = sortRecent(items);
  const dailyGroups = [...buildDailyGroups(items).values()];
  const isDailyView = viewMode === "days" && !selectedControl;
  const isWeeklyView = viewMode === "weeks" && !selectedControl;
  const userEmpresas = [
    ...new Set([
      ...(Array.isArray(auth?.usuario?.empresas) ? auth.usuario.empresas : []),
      auth?.usuario?.empresa,
    ].map((empresa) => empresa?.trim()).filter(Boolean)),
  ];
  const hasCompany = Boolean(userEmpresas.length);
  const canWrite =
    auth?.usuario?.role === "admin" || auth?.usuario?.role === "funcionario";
  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="eyebrow">PAINEL DE CONTROLE</p>
          <h1>Relatórios de controle de pragas</h1>
          <p>Consulte o histórico ou registre um novo serviço.</p>
        </div>
        {canWrite && (
          <button className="primary" onClick={() => navigate("/novo")}>
            ＋ Novo relatório
          </button>
        )}
      </div>
      {!canWrite && !hasCompany ? (
        <div className="notice">
          Seu usuário ainda não está vinculado a uma empresa.
        </div>
      ) : (
        !canWrite && (
          <div className="notice">
            Seu perfil possui permissão somente de leitura.
          </div>
        )
      )}
      <form
        className="dashboard-filters"
        onSubmit={(e) => {
          e.preventDefault();
          const nextQuery = query.trim();
          const nextDataOs = dataOs;
          setAppliedQuery(nextQuery);
          setAppliedDataOs(nextDataOs);
          if (selectedControl) {
            load(nextQuery, 1, nextDataOs, selectedControl, PAGE_SIZE);
            return;
          }
          if (viewMode === "folders") {
            loadOverview(nextQuery, nextDataOs);
            return;
          }
          if (viewMode === "weeks") {
            loadWeeks(nextQuery, nextDataOs);
            return;
          }
          load(nextQuery, 1, nextDataOs, "", DAILY_LIMIT);
        }}
      >
        <label className="filter-field filter-field-search">
          <span>Busca</span>
          <div>
            <AppleIcon name="search" size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="O.S., cliente, lote..."
              aria-label="Buscar relatórios"
            />
          </div>
        </label>
        <label className="filter-field filter-field-date">
          <span>Data da O.S.</span>
          <DateInput
            value={dataOs}
            onChange={setDataOs}
            aria-label="Filtrar por data da O.S."
          />
        </label>
        <div className="filter-actions">
          {hasActiveFilters && (
            <button
              className="secondary"
              type="button"
              onClick={clearFilters}
            >
              Limpar
            </button>
          )}
          <button className="primary" type="submit">
            Buscar
          </button>
        </div>
      </form>
      {!selectedControl && (
        <div className="dashboard-view-tabs" aria-label="Visualização dos relatórios">
          <button
            className={viewMode === "folders" ? "active" : ""}
            type="button"
            onClick={() => switchViewMode("folders")}
          >
            Por tipo
          </button>
          <button
            className={viewMode === "days" ? "active" : ""}
            type="button"
            onClick={() => switchViewMode("days")}
          >
            Por dia
          </button>
          <button
            className={viewMode === "weeks" ? "active" : ""}
            type="button"
            onClick={() => switchViewMode("weeks")}
          >
            Por semana
          </button>
        </div>
      )}
      <div className="section-title">
        <div>
          <h2>
            {selectedControl
              || (isDailyView && "Relatórios por dia")
              || (isWeeklyView && "Relatórios semanais")
              || "Pastas de relatórios"}
          </h2>
          {selectedControl && (
            <button
              className="link folder-back"
              type="button"
              onClick={closeControlFolder}
            >
              ← Voltar às pastas
            </button>
          )}
        </div>
        <span>
          {pagination.total} registro{pagination.total !== 1 && "s"}
        </span>
      </div>
      {loading ? (
        selectedControl ? (
          <ReportSkeletonGrid count={6} />
        ) : isDailyView ? (
          <DailySkeletonList count={4} />
        ) : isWeeklyView ? (
          <WeeklySkeletonList count={3} />
        ) : (
          <>
            <FolderSkeletonGrid count={6} />
            <div className="section-title latest-title">
              <h2>Últimos relatórios criados</h2>
              <span>carregando…</span>
            </div>
            <ReportSkeletonGrid count={3} />
          </>
        )
      ) : (isWeeklyView
        ? semanas.length === 0
        : !selectedControl && !isDailyView
          ? controlFolders.length === 0 && !pagination.total && !latestItems.length
          : items.length === 0) ? (
        <div className="empty">
          <b>Nenhum relatório encontrado</b>
          <span>Cadastre seu primeiro serviço ou altere a busca.</span>
        </div>
      ) : (
        <>
          {!selectedControl && !isDailyView && !isWeeklyView && (
            <div className="folder-grid">
              {controlFolders.map((folder) => (
                <button
                  className="folder-card"
                  key={folder.tipoControle}
                  type="button"
                  onClick={() => openControlFolder(folder.tipoControle)}
                >
                  <span className="folder-visual" aria-hidden="true">
                    <span className="folder-tab" />
                    <span className="folder-body">
                      <span className="folder-preview">
                        {folder.cover ? (
                          <img src={folder.cover} alt="" />
                        ) : (
                          <span className="folder-placeholder">
                            <AppleIcon name="folder" size={28} />
                          </span>
                        )}
                      </span>
                    </span>
                  </span>
                  <span className="folder-copy">
                    <b>{folder.tipoControle}</b>
                    <small>
                      {folder.total} relatório{folder.total !== 1 && "s"} · Mais recente em{" "}
                      {formatDate(folder.latestDate)}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {(isDailyView || isWeeklyView) && shareNotice && (
            <div className="notice weekly-share-notice">
              <span>{shareNotice}</span>
              {whatsappPendingUrl && (
                <a
                  className="whatsapp weekly-tipo-share"
                  href={whatsappPendingUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir WhatsApp
                </a>
              )}
            </div>
          )}
          {isDailyView && (
            <div className="weekly-report-list daily-share-list">
              {dailyGroups.map((group) => {
                const expanded = expandedDays.has(group.key);
                const tipos = consolidateDailyBuckets(group.reports, "tipo");
                const clientes = consolidateDailyBuckets(group.reports, "cliente");
                return (
                  <section className={`weekly-report-card${expanded ? " open" : ""}`} key={group.key}>
                    <button
                      className="weekly-report-toggle"
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => toggleDay(group.key)}
                    >
                      <div className="weekly-report-heading">
                        <b>{group.label}</b>
                        <span>{group.inicio || group.key}</span>
                      </div>
                      <div className="weekly-report-meta">
                        <span>
                          {group.reports.length} relatório{group.reports.length !== 1 && "s"}
                        </span>
                        <AppleIcon name={expanded ? "chevronUp" : "chevronDown"} size={18} />
                      </div>
                    </button>
                    {expanded && (
                      <div className="weekly-report-body weekly-report-body-flat">
                        <div className="daily-share-section">
                          <h3 className="daily-share-heading">Por tipo</h3>
                          <div className="weekly-tipo-list">
                            {tipos.map((bucket) => {
                              const bucketKey = `${group.weekKey}::tipo::${bucket.chave}`;
                              const aberto = expandedDailyBuckets.has(bucketKey);
                              const busy = sharingTipoKey === bucketKey;
                              return (
                                <article className={`weekly-tipo-card${aberto ? " open" : ""}`} key={bucketKey}>
                                  <button
                                    className="weekly-tipo-toggle"
                                    type="button"
                                    aria-expanded={aberto}
                                    onClick={() => toggleDailyBucket(bucketKey)}
                                  >
                                    <b>{bucket.label}</b>
                                    <span>
                                      {bucket.total}
                                      <AppleIcon name={aberto ? "chevronUp" : "chevronDown"} size={16} />
                                    </span>
                                  </button>
                                  {aberto && (
                                    <div className="weekly-tipo-body">
                                      {canWrite && (
                                        <div className="weekly-tipo-actions">
                                          <button
                                            className="secondary weekly-tipo-share"
                                            type="button"
                                            disabled={busy || !bucket.itens.length}
                                            onClick={() => shareDayBucket(group, bucket, "tipo", "copy")}
                                          >
                                            {busy ? "Gerando…" : "Copiar link do pacote"}
                                          </button>
                                          <button
                                            className="whatsapp weekly-tipo-share"
                                            type="button"
                                            disabled={busy || !bucket.itens.length}
                                            onClick={() => shareDayBucket(group, bucket, "tipo", "whatsapp")}
                                          >
                                            {busy ? "Gerando…" : "WhatsApp"}
                                          </button>
                                          <button
                                            className="secondary weekly-tipo-share"
                                            type="button"
                                            disabled={busy || !bucket.itens.length}
                                            onClick={() => shareDayBucket(group, bucket, "tipo", "revoke")}
                                          >
                                            Revogar
                                          </button>
                                        </div>
                                      )}
                                      <div className="weekly-tipo-tags">
                                        {bucket.itens.map((item) => (
                                          <button
                                            className="report-tag"
                                            key={item.id}
                                            type="button"
                                            onClick={() => navigate(`/relatorios/${item.id}`)}
                                          >
                                            <span>{reportTagText(item)}</span>
                                            <small>{resumoRelatorio(item)}</small>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                        </div>
                        <div className="daily-share-section">
                          <h3 className="daily-share-heading">Por cliente</h3>
                          <div className="weekly-tipo-list">
                            {clientes.map((bucket) => {
                              const bucketKey = `${group.weekKey}::cliente::${bucket.chave}`;
                              const aberto = expandedDailyBuckets.has(bucketKey);
                              const busy = sharingTipoKey === bucketKey;
                              return (
                                <article className={`weekly-tipo-card${aberto ? " open" : ""}`} key={bucketKey}>
                                  <button
                                    className="weekly-tipo-toggle"
                                    type="button"
                                    aria-expanded={aberto}
                                    onClick={() => toggleDailyBucket(bucketKey)}
                                  >
                                    <b>{bucket.label}</b>
                                    <span>
                                      {bucket.total}
                                      <AppleIcon name={aberto ? "chevronUp" : "chevronDown"} size={16} />
                                    </span>
                                  </button>
                                  {aberto && (
                                    <div className="weekly-tipo-body">
                                      {canWrite && (
                                        <div className="weekly-tipo-actions">
                                          <button
                                            className="secondary weekly-tipo-share"
                                            type="button"
                                            disabled={busy || !bucket.itens.length}
                                            onClick={() => shareDayBucket(group, bucket, "cliente", "copy")}
                                          >
                                            {busy ? "Gerando…" : "Copiar link do pacote"}
                                          </button>
                                          <button
                                            className="whatsapp weekly-tipo-share"
                                            type="button"
                                            disabled={busy || !bucket.itens.length}
                                            onClick={() => shareDayBucket(group, bucket, "cliente", "whatsapp")}
                                          >
                                            {busy ? "Gerando…" : "WhatsApp"}
                                          </button>
                                          <button
                                            className="secondary weekly-tipo-share"
                                            type="button"
                                            disabled={busy || !bucket.itens.length}
                                            onClick={() => shareDayBucket(group, bucket, "cliente", "revoke")}
                                          >
                                            Revogar
                                          </button>
                                        </div>
                                      )}
                                      <div className="weekly-tipo-tags">
                                        {bucket.itens.map((item) => (
                                          <button
                                            className="report-tag"
                                            key={item.id}
                                            type="button"
                                            onClick={() => navigate(`/relatorios/${item.id}`)}
                                          >
                                            <span>{reportTagText(item)}</span>
                                            <small>{resumoRelatorio(item)}</small>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
          {isWeeklyView && (
            <div className="weekly-report-list">
              {semanas.map((semana) => {
                const expanded = expandedWeeks.has(semana.weekKey);
                const tipos = consolidateWeekTipos(semana);
                return (
                  <section className={`weekly-report-card${expanded ? " open" : ""}`} key={semana.weekKey}>
                    <button
                      className="weekly-report-toggle"
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => toggleWeek(semana.weekKey)}
                    >
                      <div className="weekly-report-heading">
                        <b>{weekRangeLabel(semana.inicio, semana.fim)}</b>
                        <span>{semana.weekKey}</span>
                      </div>
                      <div className="weekly-report-meta">
                        <span>
                          {semana.total} serviço{semana.total !== 1 && "s"}
                        </span>
                        <AppleIcon name={expanded ? "chevronUp" : "chevronDown"} size={18} />
                      </div>
                    </button>
                    {expanded && (
                      <div className="weekly-report-body weekly-report-body-flat">
                        {tipos.length === 0 ? (
                          <p className="muted">Nenhum serviço nesta semana.</p>
                        ) : (
                          <div className="weekly-tipo-list">
                            {tipos.map((tipo) => {
                              const tipoKey = `${semana.weekKey}::${tipo.tipoControle}`;
                              const tipoAberto = expandedWeekTipos.has(tipoKey);
                              return (
                                <article
                                  className={`weekly-tipo-card${tipoAberto ? " open" : ""}`}
                                  key={tipoKey}
                                >
                                  <button
                                    className="weekly-tipo-toggle"
                                    type="button"
                                    aria-expanded={tipoAberto}
                                    onClick={() => toggleWeekTipo(semana.weekKey, tipo.tipoControle)}
                                  >
                                    <b>{tipo.tipoControle}</b>
                                    <span>
                                      {tipo.total}
                                      <AppleIcon name={tipoAberto ? "chevronUp" : "chevronDown"} size={16} />
                                    </span>
                                  </button>
                                  {tipoAberto && (
                                    <div className="weekly-tipo-body">
                                      <div className="weekly-tipo-actions">
                                        <button
                                          className="secondary weekly-tipo-share"
                                          type="button"
                                          disabled={sharingTipoKey === tipoKey || !tipo.itens.length}
                                          onClick={() => shareWeekTipo(semana, tipo, "copy")}
                                        >
                                          {sharingTipoKey === tipoKey
                                            ? "Gerando…"
                                            : "Copiar link do pacote"}
                                        </button>
                                        <button
                                          className="whatsapp weekly-tipo-share"
                                          type="button"
                                          disabled={sharingTipoKey === tipoKey || !tipo.itens.length}
                                          onClick={() => shareWeekTipo(semana, tipo, "whatsapp")}
                                        >
                                          {sharingTipoKey === tipoKey
                                            ? "Gerando…"
                                            : "WhatsApp"}
                                        </button>
                                        <button
                                          className="secondary weekly-tipo-share"
                                          type="button"
                                          disabled={sharingTipoKey === tipoKey || !tipo.itens.length}
                                          onClick={() => shareWeekTipo(semana, tipo, "revoke")}
                                        >
                                          Revogar
                                        </button>
                                      </div>
                                      <div className="weekly-tipo-tags">
                                        {tipo.itens.map((item) => (
                                          <button
                                            className="report-tag"
                                            key={item.id}
                                            type="button"
                                            onClick={() => navigate(`/relatorios/${item.id}`)}
                                          >
                                            <span>{item.numeroOs || item.id}</span>
                                            <small>Abrir</small>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
          {selectedControl && (
            <div className="report-grid">
              {sortedItems.map((item) => (
                <ReportCard
                  key={item.id}
                  item={item}
                  onOpen={() => navigate(`/relatorios/${item.id}`)}
                />
              ))}
            </div>
          )}
          {!selectedControl && !isDailyView && !isWeeklyView && latestItems.length > 0 && (
            <>
              <div className="section-title latest-title">
                <h2>Últimos relatórios criados</h2>
                <span>9 mais recentes</span>
              </div>
              <div className="report-grid latest-report-grid">
                {latestItems.map((item) => (
                  <ReportCard
                    key={item.id}
                    item={item}
                    onOpen={() => navigate(`/relatorios/${item.id}`)}
                  />
                ))}
              </div>
            </>
          )}
          {(selectedControl || isDailyView) && pagination.totalPaginas > 1 && (
            <nav className="pagination" aria-label="Paginação de relatórios">
              <button
                className="secondary pagination-button"
                disabled={loading || !pagination.temPaginaAnterior}
                onClick={() =>
                  load(
                    appliedQuery,
                    pagination.pagina - 1,
                    appliedDataOs,
                    selectedControl,
                    selectedControl ? PAGE_SIZE : DAILY_LIMIT,
                  )
                }
                type="button"
              >
                <AppleIcon name="chevronLeft" size={17} />
                Anterior
              </button>
              <span>
                Página {pagination.pagina} de {pagination.totalPaginas}
              </span>
              <button
                className="secondary pagination-button"
                disabled={loading || !pagination.temProximaPagina}
                onClick={() =>
                  load(
                    appliedQuery,
                    pagination.pagina + 1,
                    appliedDataOs,
                    selectedControl,
                    selectedControl ? PAGE_SIZE : DAILY_LIMIT,
                  )
                }
                type="button"
              >
                Próxima
                <AppleIcon name="chevronRight" size={17} />
              </button>
            </nav>
          )}
        </>
      )}
    </Layout>
  );
}
