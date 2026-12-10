import { getAllFields, isCarregamento, TOOLTIPS } from "../../../domain/relatorio";
import { cn } from "../../../lib/cn";
import { CARD_CLASS, MUTED_TEXT_CLASS, SECTION_TITLE_CLASS } from "../../../styles/uiClasses";
import { formatDate, formatValue } from "../../../utils/formatters";
import { InfoTip } from "../../ui";
import {
  AERACAO_TOOLTIP,
  aeracaoStatus,
  isRepeatableValue,
  reportLotQuantities,
  reportLots,
  serviceDataEntries,
} from "./reportDetailUtils";

const FALLBACK_LABELS = {
  empresa: "Empresa",
  unidadeCliente: "Unidade / Cliente",
  areaSetor: "Área / setor",
  realizadoPor: "Técnico responsável",
  cliente: "Cliente",
  produto: "Produto",
  placaVeiculo: "Placa do veículo",
  dataInicio: "Data início",
  dataFim: "Data fim",
  lotes: "Lotes",
};

function labelsFor(tipo) {
  const labels = { ...FALLBACK_LABELS };
  for (const field of getAllFields(tipo)) {
    if (field.scope === "top" && FALLBACK_LABELS[field.key]) labels[field.key] = field.label;
  }
  return labels;
}

const TABLE_CLASS = "w-full border-collapse text-left text-sm";
const TH_CLASS = "border-b border-separator px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-secondary-label";
const TD_CLASS = "border-b border-separator px-3 py-2 align-top text-label last:border-b-0";

function Row({ label, tooltip, children }) {
  return (
    <div className="grid min-w-0 gap-1 py-3 first:pt-0 last:pb-0">
      <dt className="inline-flex items-center gap-1 text-xs font-semibold text-secondary-label">
        {label}
        {tooltip ? <InfoTip content={tooltip} label={`Sobre ${label}`} /> : null}
      </dt>
      <dd className="min-w-0 break-words text-[15px] font-medium text-label">{children}</dd>
    </div>
  );
}

function LotQuantitiesTable({ rows }) {
  return (
    <div className="overflow-x-auto rounded-md border border-separator">
      <table className={TABLE_CLASS}>
        <thead className="bg-surface-muted">
          <tr>
            <th scope="col" className={TH_CLASS}>Lote</th>
            <th scope="col" className={TH_CLASS}>Quantidade</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((linha, index) => (
            <tr key={`${linha.lote}-${index}`}>
              <td className={cn(TD_CLASS, "font-semibold")}>{linha.lote || "-"}</td>
              <td className={TD_CLASS}>{linha.quantidade || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Repeatable answers (traps, nests, bait points) as a compact table. */
function RepeatableTable({ rows, caption }) {
  const indexKey = rows.some((row) => row.Item != null) ? "Item" : rows.some((row) => row.Ponto != null) ? "Ponto" : null;
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((key) => key !== indexKey);
  return (
    <div className="overflow-x-auto rounded-md border border-separator">
      <table className={TABLE_CLASS}>
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface-muted">
          <tr>
            <th scope="col" className={TH_CLASS}>{indexKey || "#"}</th>
            {columns.map((column) => (
              <th key={column} scope="col" className={TH_CLASS}>
                <span className="inline-flex items-center gap-1">
                  {column}
                  {TOOLTIPS[column] ? <InfoTip content={TOOLTIPS[column]} label={`Sobre ${column}`} /> : null}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row[indexKey] ?? ""}-${index}`}>
              <th scope="row" className={cn(TD_CLASS, "whitespace-nowrap font-semibold")}>{indexKey ? row[indexKey] ?? index + 1 : index + 1}</th>
              {columns.map((column) => (
                <td key={column} className={TD_CLASS}>{formatValue(row[column]) || "-"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <section className={cn(CARD_CLASS, "grid content-start gap-4")}>
      <h2 className={SECTION_TITLE_CLASS}>{title}</h2>
      {children}
    </section>
  );
}

/**
 * "Identificação" and "Dados do serviço" cards (read-only), with the same
 * visibility rules as the legacy detail page.
 * @param {{ item: object }} props
 */
export function ReportFields({ item }) {
  const labels = labelsFor(item.tipoControle);
  const carregamento = isCarregamento(item.tipoControle);
  const lotesQuantidades = reportLotQuantities(item);
  const lotes = reportLots(item);
  const aeracao = aeracaoStatus(item);
  const dados = serviceDataEntries(item);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <Card title="Identificação">
        <dl className="grid divide-y divide-separator">
          <Row label={labels.empresa}>{item.empresa || "-"}</Row>
          {!carregamento ? <Row label={labels.unidadeCliente}>{item.unidadeCliente || "-"}</Row> : null}
          {item.cliente ? <Row label={labels.cliente}>{item.cliente}</Row> : null}
          {item.produto ? <Row label={labels.produto}>{item.produto}</Row> : null}
          {!lotesQuantidades.length && lotes.length > 0 ? <Row label={labels.lotes}>{lotes.join(" | ")}</Row> : null}
          {item.quantidade && !lotesQuantidades.length ? <Row label="Quantidade">{item.quantidade}</Row> : null}
          {lotesQuantidades.length > 0 ? (
            <Row label="Quantidade por lote"><LotQuantitiesTable rows={lotesQuantidades} /></Row>
          ) : null}
          {item.placaVeiculo ? <Row label={labels.placaVeiculo} tooltip={TOOLTIPS["Placa do veículo"]}>{item.placaVeiculo}</Row> : null}
          {aeracao?.aerado ? (
            <Row label="Aeração" tooltip={AERACAO_TOOLTIP}>
              Aerado{aeracao.data ? ` · ${formatDate(aeracao.data)}` : ""}
            </Row>
          ) : null}
          {!carregamento ? (
            <>
              <Row label={labels.areaSetor}>{item.areaSetor || "-"}</Row>
              <Row label={labels.realizadoPor}>{item.realizadoPor || "-"}</Row>
            </>
          ) : null}
          {item.dataInicio ? <Row label={labels.dataInicio}>{formatDate(item.dataInicio)}</Row> : null}
          {item.dataFim ? <Row label={labels.dataFim}>{formatDate(item.dataFim)}</Row> : null}
        </dl>
      </Card>
      <Card title="Dados do serviço">
        {dados.length ? (
          <dl className="grid divide-y divide-separator">
            {dados.map(([key, value]) => (
              <Row key={key} label={key} tooltip={TOOLTIPS[key]}>
                {isRepeatableValue(value) ? <RepeatableTable rows={value} caption={key} /> : formatValue(value)}
              </Row>
            ))}
          </dl>
        ) : (
          <p className={MUTED_TEXT_CLASS}>Nenhum campo adicional informado.</p>
        )}
      </Card>
    </div>
  );
}
