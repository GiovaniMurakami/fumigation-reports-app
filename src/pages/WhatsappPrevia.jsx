import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { Field } from "../components/Field";
import { Layout } from "../components/Layout";
import { extrairFotosDoZip, lerZipWhatsapp, revogarUrls } from "../utils/whatsappZip";

function formatarQuando(epoch) {
  if (!epoch) return "—";
  return new Date(epoch * 1000).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function PacoteCard({ pacote, urlsFotos, onPedirFotos, onAbrirFoto }) {
  const ref = useRef(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisivel(true);
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visivel || !pacote.anexos?.length) return;
    const faltando = pacote.anexos.some((anexo) => !urlsFotos[anexo]);
    if (faltando) onPedirFotos(pacote);
  }, [visivel, pacote, urlsFotos, onPedirFotos]);

  return (
    <article ref={ref} className={`wa-previa-card${pacote.alerta ? " alerta" : ""}`}>
      <header>
        <span className="wa-id">#{pacote.id}</span>
        <span className="lot">{pacote.tipoControle || "sem tipo"}</span>
        {pacote.alerta ? <span className="wa-warn">revisar</span> : null}
      </header>
      <div className="wa-meta">
        <div><b>Técnico</b> {pacote.nomePerfil || pacote.de}</div>
        <div><b>Quando</b> {formatarQuando(pacote.inicio)} → {formatarQuando(pacote.fim)}</div>
        {pacote.clienteAncora ? <div><b>Cliente</b> {pacote.clienteAncora}</div> : null}
        <div><b>Fotos</b> {pacote.fotos || pacote.anexos?.length || 0}</div>
      </div>
      {pacote.ancora ? <blockquote>{pacote.ancora}</blockquote> : <p className="muted">Sem âncora de texto.</p>}
      <h3>Textos</h3>
      {pacote.textos?.length ? (
        <ul className="wa-textos">
          {pacote.textos.map((texto) => <li key={texto}>{texto}</li>)}
        </ul>
      ) : (
        <p className="muted">Sem texto.</p>
      )}
      <h3>Fotos</h3>
      <div className="wa-grid">
        {(pacote.anexos || []).map((anexo) => {
          const src = urlsFotos[anexo];
          return src ? (
            <button
              key={anexo}
              type="button"
              className="wa-thumb"
              title={anexo}
              onClick={() => onAbrirFoto(src)}
            >
              <img src={src} alt="" loading="lazy" />
            </button>
          ) : (
            <div key={anexo} className="wa-thumb placeholder" title={anexo}>…</div>
          );
        })}
        {!pacote.anexos?.length ? <p className="muted">Sem fotos neste pacote.</p> : null}
      </div>
    </article>
  );
}

export function WhatsappPrevia() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const zipRef = useRef(null);
  const urlsRef = useRef(new Map());
  const pedidosRef = useRef(new Set());

  const [empresa, setEmpresa] = useState("Bio Safe Pest");
  const [desde, setDesde] = useState("");
  const [empresas, setEmpresas] = useState([]);
  const [arquivoNome, setArquivoNome] = useState("");
  const [resultado, setResultado] = useState(null);
  const [urlsFotos, setUrlsFotos] = useState({});
  const [lightbox, setLightbox] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filtroTecnico, setFiltroTecnico] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [busca, setBusca] = useState("");
  const [soAlertas, setSoAlertas] = useState(false);

  useEffect(() => {
    if (auth?.usuario?.role !== "admin") return;
    api.listarEmpresas()
      .then((data) => {
        const itens = data.itens || [];
        setEmpresas(itens);
        if (itens[0]?.nome) setEmpresa((atual) => atual || itens[0].nome);
      })
      .catch(() => {});
  }, [auth?.usuario?.role]);

  useEffect(() => () => {
    revogarUrls(urlsRef.current);
    zipRef.current = null;
  }, []);

  if (auth?.usuario?.role !== "admin") return <Navigate to="/" replace />;

  const limpar = () => {
    revogarUrls(urlsRef.current);
    zipRef.current = null;
    pedidosRef.current.clear();
    setArquivoNome("");
    setResultado(null);
    setUrlsFotos({});
    setLightbox("");
    setError("");
    setFiltroTecnico("");
    setFiltroTipo("");
    setBusca("");
    setSoAlertas(false);
  };

  const carregarZip = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    limpar();
    setArquivoNome(file.name);
    try {
      const lido = await lerZipWhatsapp(file);
      zipRef.current = lido;
      const data = await api.segmentarPreviaWhatsapp({
        chat: lido.chat,
        empresa: empresa.trim(),
        desde: desde || undefined,
      });
      setResultado(data);
    } catch (e) {
      setError(e.message || "Falha ao montar a prévia.");
      limpar();
    } finally {
      setBusy(false);
    }
  };

  const pedirFotos = useCallback(async (pacote) => {
    const zip = zipRef.current;
    if (!zip || !pacote?.anexos?.length) return;
    const chave = pacote.id;
    if (pedidosRef.current.has(chave)) return;
    pedidosRef.current.add(chave);
    try {
      const novos = await extrairFotosDoZip(zip.bytes, zip.porBasename, pacote.anexos);
      for (const [nome, url] of novos.entries()) {
        const anterior = urlsRef.current.get(nome);
        if (anterior) URL.revokeObjectURL(anterior);
        urlsRef.current.set(nome, url);
      }
      setUrlsFotos(Object.fromEntries(urlsRef.current));
    } catch {
      pedidosRef.current.delete(chave);
    }
  }, []);

  const pacotesVisiveis = useMemo(() => {
    const lista = resultado?.pacotes || [];
    const q = busca.trim().toLowerCase();
    return lista.filter((pacote) => {
      if (filtroTecnico && (pacote.nomePerfil || pacote.de) !== filtroTecnico) return false;
      if (filtroTipo && (pacote.tipoControle || "(sem tipo)") !== filtroTipo) return false;
      if (soAlertas && !pacote.alerta) return false;
      if (!q) return true;
      const blob = [
        pacote.ancora,
        pacote.clienteAncora,
        pacote.tipoControle,
        pacote.nomePerfil,
        ...(pacote.textos || []),
      ].join("\n").toLowerCase();
      return blob.includes(q);
    });
  }, [resultado, filtroTecnico, filtroTipo, busca, soAlertas]);

  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="eyebrow">WhatsApp · modo temporário</p>
          <h1>Prévia do ZIP</h1>
          <p>O arquivo fica só no navegador. Nada é importado no Mongo/S3 até você confirmar depois.</p>
        </div>
        <button type="button" className="secondary" onClick={() => navigate("/")}>Voltar</button>
      </div>

      <div className="notice">
        Modo temporário — segmentação via API; fotos resolvidas localmente a partir do ZIP.
      </div>

      <form
        className="wa-previa-form report-form"
        onSubmit={(event) => {
          event.preventDefault();
          const input = event.currentTarget.elements.namedItem("zip");
          const file = input?.files?.[0];
          if (!file) {
            setError("Selecione o ZIP exportado do WhatsApp.");
            return;
          }
          if (!empresa.trim()) {
            setError("Informe a empresa.");
            return;
          }
          carregarZip(file);
        }}
      >
        <section className="form-section">
          <div className="section-number">1</div>
          <div>
            <h2>Arquivo e filtros</h2>
            <div className="form-grid">
              <Field label="Empresa" value={empresa} onChange={setEmpresa} list="wa-empresas" required />
              <datalist id="wa-empresas">
                {empresas.map((item) => <option key={item.id || item.nome} value={item.nome} />)}
              </datalist>
              <Field label="Desde (opcional)" type="date" value={desde} onChange={setDesde} />
            </div>
            <label className="dropzone">
              <b>{arquivoNome || "Solte ou escolha o ZIP do WhatsApp"}</b>
              <span>Export completo com _chat.txt e PHOTO-*.jpg</span>
              <input
                name="zip"
                type="file"
                accept=".zip,application/zip"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file && empresa.trim()) carregarZip(file);
                }}
              />
            </label>
            <div className="form-actions">
              <button type="button" className="secondary" onClick={limpar} disabled={busy}>Limpar</button>
              <button type="submit" className="primary" disabled={busy}>
                {busy ? "Segmentando…" : "Gerar prévia"}
              </button>
            </div>
          </div>
        </section>
      </form>

      {error ? <div className="error">{error}</div> : null}

      {resultado ? (
        <>
          <div className="section-title">
            <h2>Pacotes estimados</h2>
            <span>
              {resultado.pacotes?.length || 0} pacotes · {resultado.mensagens} msgs · {resultado.fotos} fotos · {resultado.alertas} alertas
            </span>
          </div>

          <div className="wa-previa-filters">
            <label className="field">
              <span>Técnico</span>
              <select value={filtroTecnico} onChange={(e) => setFiltroTecnico(e.target.value)}>
                <option value="">Todos</option>
                {(resultado.porTecnico || []).map((item) => (
                  <option key={item.nome} value={item.nome}>{item.nome} ({item.quantidade})</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Tipo</span>
              <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
                <option value="">Todos</option>
                {(resultado.porTipo || []).map((item) => (
                  <option key={item.nome} value={item.nome}>{item.nome} ({item.quantidade})</option>
                ))}
              </select>
            </label>
            <Field label="Busca" value={busca} onChange={setBusca} placeholder="âncora, cliente, texto…" />
            <label className="wa-check">
              <input type="checkbox" checked={soAlertas} onChange={(e) => setSoAlertas(e.target.checked)} />
              Só alertas
            </label>
          </div>

          <div className="wa-previa-list">
            {pacotesVisiveis.map((pacote) => (
              <PacoteCard
                key={pacote.id}
                pacote={pacote}
                urlsFotos={urlsFotos}
                onPedirFotos={pedirFotos}
                onAbrirFoto={setLightbox}
              />
            ))}
            {!pacotesVisiveis.length ? (
              <div className="empty">
                <b>Nenhum pacote com esses filtros</b>
                <span>Ajuste técnico, tipo ou busca.</span>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {lightbox ? (
        <div className="wa-lightbox" role="dialog" aria-modal="true" onClick={() => setLightbox("")}>
          <button type="button" className="secondary" onClick={() => setLightbox("")}>Fechar</button>
          <img src={lightbox} alt="Foto ampliada" onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}
    </Layout>
  );
}
