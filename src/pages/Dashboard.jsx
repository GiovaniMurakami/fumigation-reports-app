import { useEffect, useState } from "react";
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
} from "../components/Skeleton";
import { formatDate, formatDateOnly } from "../utils/formatters";
import { filtrarPastasPorTipos } from "../utils/reportAccess";

const PAGE_SIZE = 20;
const OVERVIEW_LIMIT = 40;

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

const buildDailyGroups = (reports) =>
  sortRecent(reports).reduce((groups, report) => {
    const label = dayLabel(report.dataTratamento);
    const current = groups.get(label) || {
      label,
      date: report.dataTratamento,
      reports: [],
    };
    current.reports.push(report);
    groups.set(label, current);
    return groups;
  }, new Map());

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
  useEffect(() => {
    loadOverview("", "");
  }, []);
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
  const switchViewMode = (mode) => {
    setViewMode(mode);
    setSelectedControl("");
    if (mode === "folders") {
      loadOverview(appliedQuery, appliedDataOs);
      return;
    }
    load(appliedQuery, 1, appliedDataOs, "", OVERVIEW_LIMIT);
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
          load(nextQuery, 1, nextDataOs, "", OVERVIEW_LIMIT);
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
        </div>
      )}
      <div className="section-title">
        <div>
          <h2>{selectedControl || (isDailyView ? "Relatórios por dia" : "Pastas de relatórios")}</h2>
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
      ) : (!selectedControl && !isDailyView
        ? controlFolders.length === 0 && !pagination.total && !latestItems.length
        : items.length === 0) ? (
        <div className="empty">
          <b>Nenhum relatório encontrado</b>
          <span>Cadastre seu primeiro serviço ou altere a busca.</span>
        </div>
      ) : (
        <>
          {!selectedControl && !isDailyView && (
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
          {isDailyView && (
            <div className="daily-report-list">
              {dailyGroups.map((group) => (
                <section className="daily-report-row" key={`${group.label}-${group.date || ""}`}>
                  <div className="daily-report-date">
                    <b>{group.label}</b>
                    <span>
                      {group.reports.length} relatório{group.reports.length !== 1 && "s"}
                    </span>
                  </div>
                  <div className="daily-report-tags">
                    {group.reports.map((item) => (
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
                </section>
              ))}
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
          {!selectedControl && !isDailyView && latestItems.length > 0 && (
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
                    selectedControl ? PAGE_SIZE : OVERVIEW_LIMIT,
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
                    selectedControl ? PAGE_SIZE : OVERVIEW_LIMIT,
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
