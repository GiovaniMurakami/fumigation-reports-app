import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Layout } from "../components/Layout";
import { WeeklySkeletonList } from "../components/Skeleton";
import { formatDate, formatDateOnly } from "../utils/formatters";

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

export function PacotePublico() {
  const { token } = useParams();
  const [pacote, setPacote] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ativo = true;
    setLoading(true);
    setError("");
    api.publicoPacote(token)
      .then((data) => {
        if (ativo) setPacote(data);
      })
      .catch((err) => {
        if (ativo) setError(err.message || "Pacote não encontrado.");
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });
    return () => {
      ativo = false;
    };
  }, [token]);

  return (
    <Layout>
      <div className="page-head">
        <div>
          <p className="eyebrow">PACOTE COMPARTILHADO</p>
          <h1>{pacote?.titulo || pacote?.tipoControle || "Relatórios compartilhados"}</h1>
          <p>
            {pacote
              ? `${weekRangeLabel(pacote.inicio, pacote.fim)} · ${pacote.total} relatório${pacote.total !== 1 ? "s" : ""}`
              : "Carregando pacote público…"}
          </p>
        </div>
      </div>

      {loading && <WeeklySkeletonList count={2} />}
      {error && <div className="error">{error}</div>}

      {!loading && !error && pacote && (
        <div className="pack-public-list">
          {(pacote.itens || []).map((item) => (
            <a
              className="pack-public-card"
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noreferrer"
            >
              {item.capa ? (
                <img src={item.capa} alt="" />
              ) : (
                <div className="pack-public-placeholder">Bio Safe Pest</div>
              )}
              <div>
                <b>{item.numeroOs || item.id}</b>
                <span>
                  {[item.empresa, item.cliente || item.unidadeCliente]
                    .filter(Boolean)
                    .join(" · ") || "Sem cliente"}
                </span>
                <small>{formatDate(item.dataTratamento)}</small>
              </div>
            </a>
          ))}
          {!pacote.itens?.length && (
            <div className="empty">
              <b>Nenhum relatório neste pacote</b>
              <span>O compartilhamento pode ter sido atualizado.</span>
            </div>
          )}
        </div>
      )}

      <p className="pack-public-foot">
        <Link to="/login">Acesso interno</Link>
      </p>
    </Layout>
  );
}
