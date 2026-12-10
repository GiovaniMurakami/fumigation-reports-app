import { CalendarDays, ExternalLink, FileText } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { EmptyState, InlineAlert, PageShell, WeeklySkeletonList } from "../components/ui";
import { usePacotePublico } from "../hooks";
import { cn } from "../lib/cn";
import { FOCUS_RING, LINK_CLASS } from "../styles/uiClasses";
import { formatDate, formatDateRange } from "../utils/formatters";

function PackageCard({ item }) {
  const subtitle = [item.empresa, item.cliente || item.unidadeCliente].filter(Boolean).join(" · ") || "Sem cliente";
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "group grid overflow-hidden rounded-lg border border-separator bg-surface shadow-card transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-tint/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        FOCUS_RING,
      )}
    >
      {item.capa ? (
        <img src={item.capa} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
      ) : (
        <div className="grid aspect-[4/3] w-full place-items-center bg-tint-soft font-display text-lg font-semibold text-tint">
          Bio Safe Pest
        </div>
      )}
      <div className="grid gap-1 p-4">
        <span className="flex items-center justify-between gap-2">
          <b className="truncate font-display text-base font-semibold text-label">{item.numeroOs || item.id}</b>
          <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-tertiary-label transition-colors group-hover:text-tint" />
        </span>
        <span className="truncate text-sm text-secondary-label">{subtitle}</span>
        <small className="inline-flex items-center gap-1 text-xs text-tertiary-label">
          <CalendarDays aria-hidden="true" className="size-3.5" />
          {formatDate(item.dataTratamento)}
        </small>
      </div>
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

export function PacotePublico() {
  const { token } = useParams();
  const { data: pacote, error, isPending } = usePacotePublico(token);
  const itens = pacote?.itens || [];

  return (
    <Layout>
      <PageShell
        eyebrow="PACOTE COMPARTILHADO"
        title={pacote?.titulo || pacote?.tipoControle || "Relatórios compartilhados"}
        description={pacote
          ? `${formatDateRange(pacote.inicio, pacote.fim)} · ${pacote.total} relatório${pacote.total !== 1 ? "s" : ""}`
          : "Carregando pacote público…"}
      >
        {isPending && !error ? <WeeklySkeletonList count={2} /> : null}
        {error ? <InlineAlert tone="error" live>{error.message || "Pacote não encontrado."}</InlineAlert> : null}
        {!isPending && !error && pacote ? (
          itens.length ? (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {itens.map((item) => (
                <li key={item.id} className="grid">
                  <PackageCard item={item} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<FileText className="size-6" />}
              title="Nenhum relatório neste pacote"
              description="O compartilhamento pode ter sido atualizado."
            />
          )
        ) : null}
        <p className="mt-10 text-center text-sm">
          <Link to="/login" className={LINK_CLASS}>Acesso interno</Link>
        </p>
      </PageShell>
    </Layout>
  );
}
