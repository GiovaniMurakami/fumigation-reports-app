import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { Field } from "../components/Field";
import { FormSection } from "../components/FormSection";
import { ImageDropzone } from "../components/ImageDropzone";
import { Layout } from "../components/Layout";
import { StockLotPicker } from "../components/StockLotPicker";
import { useToast } from "../components/Toast";
import { DynamicField } from "../components/reports/DynamicField";
import { RepeatableNestFields } from "../components/reports/RepeatableNestFields";
import { RepeatableRodentFields } from "../components/reports/RepeatableRodentFields";
import { RepeatableTrapFields } from "../components/reports/RepeatableTrapFields";
import { formCatalog } from "../formTemplates";
import { dateToIso } from "../utils/dateTime";
import { formatValue, valueOf } from "../utils/formatters";
import {
  fieldLabel,
  fumigationServiceFields,
  getTrapRows,
  masterFieldIds,
  repeatableTrapSections,
  rodentStatusHelp,
  sanitizeField,
  shouldHideField,
  technicianResponsibleLabel,
} from "../utils/reportFields";

const DRAFT_KEY = "fumigacao.novoRelatorio.ultimo";

const initialReport = {
  empresa: "",
  assinaturaIds: [],
  dadosIniciais: {},
  dadosAtividade: {},
};

function lerRascunhoPreferencias() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return {
      empresa: typeof parsed.empresa === "string" ? parsed.empresa : "",
      controle: typeof parsed.controle === "string" ? parsed.controle : "",
    };
  } catch {
    return {};
  }
}

function salvarPreferencias(empresa, controle) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ empresa, controle }));
  } catch {
    // ignore quota / private mode
  }
}

const fumigationStartDateId = "entry.1661451672";
const fumigationEndDateId = "entry.2031509747";

const moveItem = (items, index, direction) => {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = [...items];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
};

const fileKey = (file, index) =>
  `${file.name}-${file.size}-${file.lastModified}-${index}`;

function SelectedPhotoPreview({ file, index }) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <img
      className="file-list-thumb"
      src={previewUrl}
      alt={`Miniatura da foto ${index + 1}`}
    />
  );
}

async function uploadFiles(files, onProgress) {
  const results = [];
  let nextIndex = 0;
  let done = 0;
  const workers = Array.from({ length: Math.min(4, files.length) }, async () => {
    while (nextIndex < files.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await api.upload(files[index]);
      done += 1;
      onProgress(done);
    }
  });
  await Promise.all(workers);
  return results;
}

function FumigationLots({ values, onChange }) {
  const update = (index, value) =>
    onChange(
      values.map((item, itemIndex) => (itemIndex === index ? value : item)),
    );
  const remove = (index) =>
    onChange(values.filter((_, itemIndex) => itemIndex !== index));
  return (
    <div className="lotes-fields">
      {values.map((lote, index) => (
        <div className="lote-row" key={index}>
          <Field
            label={`Lote ${index + 1}`}
            value={lote}
            onChange={(value) => update(index, value)}
            placeholder="Ex.: LT-2026-0842"
          />
          {values.length > 1 && (
            <button
              type="button"
              className="remove-lote"
              onClick={() => remove(index)}
              aria-label={`Remover lote ${index + 1}`}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="add-lote"
        onClick={() => onChange([...values, ""])}
      >
        ＋ Adicionar outro lote
      </button>
    </div>
  );
}

function LoadingLots({ values, onChange }) {
  const update = (index, key, value) =>
    onChange(
      values.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    );
  const remove = (index) =>
    onChange(values.filter((_, itemIndex) => itemIndex !== index));
  return (
    <div className="lotes-fields loading-lotes-fields">
      <StockLotPicker
        onPick={(item) => {
          const quantidade = `${item.quantidade} ${item.unidade || "kg"}`.trim();
          const vazia = values.findIndex((linha) => !linha.lote && !linha.quantidade);
          if (vazia >= 0) {
            onChange(
              values.map((linha, index) =>
                index === vazia ? { lote: item.lote, quantidade } : linha,
              ),
            );
          } else {
            onChange([...values, { lote: item.lote, quantidade }]);
          }
        }}
      />
      {values.map((item, index) => (
        <div className="lote-row loading-lote-row" key={index}>
          <Field
            label={`Lote ${index + 1}`}
            value={item.lote}
            onChange={(value) => update(index, "lote", value)}
            placeholder="Ex.: LT-2026-0842"
          />
          <Field
            label="Quantidade"
            value={item.quantidade}
            onChange={(value) => update(index, "quantidade", value)}
            placeholder="Ex.: 24.000 kg"
          />
          {values.length > 1 && (
            <button
              type="button"
              className="remove-lote"
              onClick={() => remove(index)}
              aria-label={`Remover lote ${index + 1}`}
            >
              ×
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="add-lote"
        onClick={() => onChange([...values, { lote: "", quantidade: "" }])}
      >
        ＋ Adicionar outro lote
      </button>
    </div>
  );
}

export function NewReport() {
  const { auth } = useAuth();
  const preferencias = lerRascunhoPreferencias();
  const [form, setForm] = useState(() => ({
    ...initialReport,
    empresa: preferencias.empresa || "",
    dadosIniciais: preferencias.controle
      ? { "entry.1424091944": preferencias.controle }
      : {},
  }));
  const [empresas, setEmpresas] = useState([]);
  const [cadastrosGlobais, setCadastrosGlobais] = useState({ assinaturas: [] });
  const [funcionarios, setFuncionarios] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [repeatableValues, setRepeatableValues] = useState({});
  const [fumigationLotes, setFumigationLotes] = useState([""]);
  const [loadingLots, setLoadingLots] = useState([{ lote: "", quantidade: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const identificacaoRef = useRef(null);
  const setInitial = (entryId, value) =>
    setForm((current) => ({
      ...current,
      dadosIniciais: { ...current.dadosIniciais, [entryId]: value },
    }));
  const setActivity = (entryId, value) =>
    setForm((current) => ({
      ...current,
      dadosAtividade: { ...current.dadosAtividade, [entryId]: value },
    }));

  const trocarEmpresa = (empresa) => {
    setForm((current) => {
      const dadosIniciais = { ...current.dadosIniciais };
      delete dadosIniciais["entry.1721614377"];
      delete dadosIniciais["entry.1994831449"];
      return {
        ...current,
        empresa,
        assinaturaIds: [],
        dadosIniciais,
      };
    });
  };

  const trocarControle = (proximo) => {
    setForm((current) => ({
      ...current,
      dadosIniciais: {
        ...current.dadosIniciais,
        "entry.1424091944": proximo,
      },
      dadosAtividade: {},
    }));
    setRepeatableValues({});
    setFumigationLotes([""]);
    setLoadingLots([{ lote: "", quantidade: "" }]);
    requestAnimationFrame(() => {
      identificacaoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const moveFile = (index, direction) =>
    setFiles((current) => moveItem(current, index, direction));
  const removeFile = (index) =>
    setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  const controle = valueOf(form.dadosIniciais, "entry.1424091944");
  const isLoadingReport = controle === "Carregamento";
  const sectionName = formCatalog.controlToSection[controle];
  const hasLotes = sectionName === "Fumigação" || sectionName === "Carregamento";
  const rawActivityFields = sectionName
    ? formCatalog.sections[sectionName] || []
    : [];
  const activityFields =
    sectionName === "Fumigação"
      ? []
      : rawActivityFields
          .filter((field) => !shouldHideField(field, sectionName))
          .map(sanitizeField);
  const trapRows = repeatableTrapSections.has(sectionName)
    ? getTrapRows(rawActivityFields)
    : [];
  const initialFields = formCatalog.initialFields.filter(
    (field) =>
      field.entryId !== "entry.2017707091" &&
      field.entryId !== "entry.1424091944" &&
      !masterFieldIds.has(field.entryId),
  );
  const dataValue = valueOf(form.dadosIniciais, "entry.1365655116");
  const userRole = auth?.usuario?.role;
  const userEmpresas = [
    ...new Set([
      ...(Array.isArray(auth?.usuario?.empresas) ? auth.usuario.empresas : []),
      auth?.usuario?.empresa,
    ].map((empresa) => empresa?.trim()).filter(Boolean)),
  ];
  const userEmpresa = userEmpresas.length === 1 ? userEmpresas[0] : "";
  const canWrite = userRole === "admin" || userRole === "funcionario";
  const empresaRelatorio = userEmpresa || form.empresa;
  const empresaSelecionada =
    empresas.find((empresa) => empresa.nome === empresaRelatorio) || null;

  useEffect(() => {
    if (userEmpresa && !form.empresa)
      setForm((current) => ({ ...current, empresa: userEmpresa }));
  }, [userEmpresa, form.empresa]);

  useEffect(() => {
    salvarPreferencias(empresaRelatorio || form.empresa, controle || "");
  }, [empresaRelatorio, form.empresa, controle]);

  useEffect(() => {
    Promise.all([
      api.listarEmpresas(),
      api.obterCadastrosGlobais(),
      api.listarFuncionarios(),
      api.listarClientes(),
    ])
      .then(([empresasData, globaisData, funcionariosData, clientesData]) => {
        setEmpresas(empresasData.itens || []);
        setCadastrosGlobais(globaisData.cadastro || { assinaturas: [] });
        setFuncionarios(funcionariosData.itens || []);
        setClientes(clientesData.itens || []);
      })
      .catch(() => {
        setEmpresas([]);
        setCadastrosGlobais({ assinaturas: [] });
        setFuncionarios([]);
        setClientes([]);
      });
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (!empresaRelatorio) {
      setError("Selecione a empresa do relatório.");
      return;
    }
    if (!canWrite) {
      setError("Seu perfil possui apenas permissão de leitura.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const baseFields = Object.fromEntries(
        initialFields
          .map((field) => [
            fieldLabel(field),
            valueOf(form.dadosIniciais, field.entryId),
          ])
          .filter(([, value]) => value),
      );
      const activityValues = { ...form.dadosAtividade };
      const dados = Object.fromEntries(
        activityFields
          .map((field) => [
            fieldLabel(field),
            formatValue(activityValues[field.entryId]),
          ])
          .filter(([, value]) => value),
      );
      const fumigationDados =
        sectionName === "Fumigação"
          ? Object.fromEntries(
              fumigationServiceFields
                .map((field) => [
                  field.key,
                  formatValue(activityValues[field.key]),
                ])
                .filter(([, value]) => value),
            )
          : {};
      if (
        sectionName === "Captura de pombos" &&
        valueOf(form.dadosAtividade, "captura_pombos_quantidade")
      )
        dados["Quantidade capturado"] = valueOf(
          form.dadosAtividade,
          "captura_pombos_quantidade",
        );
      if (
        sectionName === "Captura de pombos" &&
        valueOf(form.dadosAtividade, "captura_pombos_observacao")
      )
        dados.Observação = valueOf(
          form.dadosAtividade,
          "captura_pombos_observacao",
        );
      if (
        sectionName === "Serviços Gerais" &&
        valueOf(form.dadosAtividade, "servicos_gerais_observacao")
      )
        dados.Observação = valueOf(
          form.dadosAtividade,
          "servicos_gerais_observacao",
        );
      const repeatableDados = repeatableTrapSections.has(sectionName)
        ? {
            [sectionName]: (repeatableValues[sectionName] || [])
              .map((item, index) => ({ Item: index + 1, ...item }))
              .filter((item) =>
                Object.entries(item).some(
                  ([key, value]) => key !== "Item" && formatValue(value),
                ),
              ),
          }
        : {};
      const nestDados =
        sectionName === "Captura de ninhos"
          ? {
              "Captura de ninhos": (repeatableValues[sectionName] || [])
                .map((item, index) => ({ Item: index + 1, ...item }))
                .filter((item) =>
                  Object.entries(item).some(
                    ([key, value]) => key !== "Item" && formatValue(value),
                  ),
                ),
            }
          : {};
      const rodentDados =
        sectionName === "Isca roedores - Ratol / GS"
          ? {
              "Isca roedores": (repeatableValues[sectionName] || [])
                .map((item, index) => ({ Ponto: index + 1, ...item }))
                .filter((item) =>
                  Object.entries(item).some(
                    ([key, value]) => key !== "Ponto" && formatValue(value),
                  ),
                ),
            }
          : {};
      const dataTratamento = dateToIso(dataValue) || new Date().toISOString();
      const dataInicio =
        controle === "Fumigação"
          ? dateToIso(valueOf(form.dadosAtividade, fumigationStartDateId))
          : undefined;
      const dataFim =
        controle === "Fumigação"
          ? dateToIso(valueOf(form.dadosAtividade, fumigationEndDateId))
          : undefined;
      const lotesRelatorio = hasLotes
        ? (isLoadingReport
            ? loadingLots.map((item) => item.lote.trim()).filter(Boolean)
            : fumigationLotes.map((lote) => lote.trim()).filter(Boolean))
        : [];
      const lotesQuantidades =
        isLoadingReport
          ? loadingLots
              .map((item) => ({
                lote: item.lote.trim(),
                quantidade: item.quantidade.trim(),
              }))
              .filter((item) => item.lote || item.quantidade)
          : [];
      if (isLoadingReport && !lotesQuantidades.length) {
        setError("Informe ao menos um lote com quantidade no carregamento.");
        setBusy(false);
        return;
      }
      if (
        isLoadingReport &&
        lotesQuantidades.some((item) => !item.lote || !item.quantidade)
      ) {
        setError("Informe lote e quantidade em todas as linhas do carregamento.");
        setBusy(false);
        return;
      }
      if (files.length) setUploadProgress({ done: 0, total: files.length });
      const fotos = await uploadFiles(files, (done) =>
        setUploadProgress({ done, total: files.length }),
      );
      const item = await api.criar({
        empresa: empresaRelatorio,
        assinaturaIds: form.assinaturaIds,
        cliente:
          controle === "Carregamento"
            ? valueOf(form.dadosAtividade, "carregamento_cliente")
            : undefined,
        produto:
          controle === "Carregamento"
            ? valueOf(form.dadosAtividade, "carregamento_produto")
            : undefined,
        quantidade: undefined,
        placaVeiculo:
          controle === "Carregamento"
            ? valueOf(form.dadosAtividade, "carregamento_placa_veiculo")
            : controle === "Fumigação"
              ? valueOf(form.dadosAtividade, "fumigacao_placa_veiculo")
              : undefined,
        dataTratamento,
        dataInicio,
        dataFim,
        lotes: hasLotes ? lotesRelatorio : undefined,
        lotesQuantidades: isLoadingReport ? lotesQuantidades : undefined,
        formularioTitulo: formCatalog.formTitle,
        unidadeCliente: isLoadingReport
          ? undefined
          : valueOf(form.dadosIniciais, "entry.1721614377"),
        areaSetor: isLoadingReport
          ? undefined
          : valueOf(form.dadosIniciais, "entry.1994831449"),
        tipoControle: controle,
        realizadoPor: isLoadingReport
          ? undefined
          : valueOf(form.dadosIniciais, "entry.558955180"),
        dados: {
          ...baseFields,
          ...dados,
          ...fumigationDados,
          ...repeatableDados,
          ...nestDados,
          ...rodentDados,
          ...(hasLotes
            ? {
                Lotes: lotesRelatorio,
              }
            : {}),
          ...(controle === "Carregamento"
            ? {
                Cliente: valueOf(form.dadosAtividade, "carregamento_cliente"),
                Produto: valueOf(form.dadosAtividade, "carregamento_produto"),
                "Lotes / quantidades": lotesQuantidades,
                "Placa do veículo": valueOf(form.dadosAtividade, "carregamento_placa_veiculo"),
                Observação: valueOf(form.dadosAtividade, "carregamento_observacao"),
              }
            : {}),
        },
        fotos,
      });
      toast("Relatório criado.", "ok");
      navigate(`/relatorios/${item.id}`);
    } catch (err) {
      setError(err.message);
      toast(err.message, "erro");
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  }

  if (!canWrite)
    return (
      <Layout>
        <button className="back" onClick={() => navigate("/")}>
          ← Voltar aos relatórios
        </button>
        <div className="empty">
          <b>Permissão somente leitura</b>
          <span>Seu usuário não pode cadastrar relatórios.</span>
        </div>
      </Layout>
    );
  return (
    <Layout>
      <button className="back" onClick={() => navigate("/")}>
        ← Voltar aos relatórios
      </button>
      <div className="form-heading">
        <p className="eyebrow">NOVO REGISTRO</p>
        <h1>Registro de controle de pragas</h1>
        <p>
          A O.S. será gerada automaticamente ao salvar no padrão OS-DDMMAA/001.
        </p>
      </div>
      <form className="report-form" onSubmit={submit}>
        <FormSection number="01" title="Empresa e controle">
          <div className="dynamic-grid">
            <label className="field">
              <span>Empresa</span>
              <select
                value={form.empresa}
                required
                disabled={Boolean(userEmpresa)}
                onChange={(e) => trocarEmpresa(e.target.value)}
              >
                <option value="">Selecione</option>
                {empresas.map((empresa) => (
                  <option key={empresa.id} value={empresa.nome}>
                    {empresa.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Controle *</span>
              <select
                value={controle}
                required
                onChange={(e) => trocarControle(e.target.value)}
              >
                <option value="">Selecione</option>
                {formCatalog.controlOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </FormSection>
        {controle && (
          <div ref={identificacaoRef}>
          <FormSection number="02" title="Identificação">
            <div className="dynamic-grid">
              {!isLoadingReport && (
                <>
                  <label className="field">
                    <span>Unidade / Cliente</span>
                    <select
                      value={valueOf(form.dadosIniciais, "entry.1721614377")}
                      onChange={(e) => setInitial("entry.1721614377", e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {(empresaSelecionada?.unidades || []).map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Área / setor</span>
                    <select
                      value={valueOf(form.dadosIniciais, "entry.1994831449")}
                      onChange={(e) => setInitial("entry.1994831449", e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {(empresaSelecionada?.areasSetores || []).map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>{technicianResponsibleLabel}</span>
                    <select
                      value={valueOf(form.dadosIniciais, "entry.558955180")}
                      onChange={(e) => setInitial("entry.558955180", e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {funcionarios.map((funcionario) => (
                        <option key={funcionario.id} value={funcionario.nome}>
                          {funcionario.nome}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              {initialFields.map((field) => (
                <DynamicField
                  key={field.entryId}
                  field={field}
                  value={valueOf(form.dadosIniciais, field.entryId)}
                  onChange={setInitial}
                  withToday={field.entryId === "entry.1365655116"}
                />
              ))}
              {cadastrosGlobais.assinaturas?.length > 0 && (
                <fieldset className="signature-picker">
                  <legend>Assinaturas no PDF</legend>
                  <p>Selecione quem deve aparecer no documento.</p>
                  <div className="signature-options">
                    {cadastrosGlobais.assinaturas.map((assinatura) => (
                      <label
                        className={`signature-option${
                          form.assinaturaIds.includes(assinatura.id)
                            ? " selected"
                            : ""
                        }`}
                        key={assinatura.id}
                      >
                        <input
                          type="checkbox"
                          checked={form.assinaturaIds.includes(assinatura.id)}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              assinaturaIds: event.target.checked
                                ? [...current.assinaturaIds, assinatura.id]
                                : current.assinaturaIds.filter(
                                    (id) => id !== assinatura.id,
                                  ),
                            }))
                          }
                        />
                        <span className="signature-check" aria-hidden="true">
                          ✓
                        </span>
                        <span className="signature-option-copy">
                          <b>{assinatura.nome}</b>
                          <small>{assinatura.cargo || "Assinante"}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          </FormSection>
          </div>
        )}
        {controle && (
          <FormSection
            number="03"
            title={sectionName === "Fumigação" ? "Dados do serviço" : sectionName || controle}
          >
            {hasLotes && (
              isLoadingReport ? (
                <LoadingLots values={loadingLots} onChange={setLoadingLots} />
              ) : (
                <FumigationLots
                  values={fumigationLotes}
                  onChange={setFumigationLotes}
                />
              )
            )}
            {sectionName === "Fumigação" && (
              <>
                <div className="dynamic-grid">
                  <Field
                    label="Data início"
                    type="date"
                    withTime
                    value={valueOf(form.dadosAtividade, fumigationStartDateId)}
                    onChange={(value) =>
                      setActivity(fumigationStartDateId, value)
                    }
                  />
                  <Field
                    label="Data fim"
                    type="date"
                    withTime
                    value={valueOf(form.dadosAtividade, fumigationEndDateId)}
                    onChange={(value) => setActivity(fumigationEndDateId, value)}
                  />
                  {fumigationServiceFields.map((field) => (
                    <Field
                      key={field.key}
                      label={field.label}
                      value={valueOf(form.dadosAtividade, field.key)}
                      onChange={(value) => setActivity(field.key, value)}
                    />
                  ))}
                  <Field
                    label="Placa do veículo"
                    value={valueOf(form.dadosAtividade, "fumigacao_placa_veiculo")}
                    onChange={(value) =>
                      setActivity("fumigacao_placa_veiculo", value.toUpperCase())
                    }
                    placeholder="Ex.: ABC1D23"
                  />
                </div>
              </>
            )}
            {sectionName === "Isca roedores - Ratol / GS" && (
              <div className="field-help">
                {rodentStatusHelp.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
            )}
            {sectionName === "Carregamento" && (
              <div className="dynamic-grid">
                <label className="field">
                  <span>Cliente</span>
                  <select
                    value={valueOf(form.dadosAtividade, "carregamento_cliente")}
                    onChange={(e) => setActivity("carregamento_cliente", e.target.value)}
                  >
                    <option value="">Selecione</option>
                    {clientes.map((cliente) => (
                      <option key={cliente.id} value={cliente.nome}>
                        {cliente.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <Field
                  label="Produto"
                  value={valueOf(form.dadosAtividade, "carregamento_produto")}
                  onChange={(value) => setActivity("carregamento_produto", value)}
                />
                <Field
                  label="Placa do veículo"
                  value={valueOf(form.dadosAtividade, "carregamento_placa_veiculo")}
                  onChange={(value) => setActivity("carregamento_placa_veiculo", value.toUpperCase())}
                  placeholder="Ex.: ABC1D23"
                />
                <Field
                  label="Observação"
                  as="textarea"
                  rows="3"
                  value={valueOf(form.dadosAtividade, "carregamento_observacao")}
                  onChange={(value) => setActivity("carregamento_observacao", value)}
                />
              </div>
            )}
            <div className="dynamic-grid">
              {activityFields.map((field) => (
                <DynamicField
                  key={field.entryId}
                  field={field}
                  value={valueOf(form.dadosAtividade, field.entryId)}
                  onChange={setActivity}
                />
              ))}
              {sectionName === "Captura de pombos" && (
                <>
                  <Field
                    label="Quantidade capturado"
                    value={valueOf(
                      form.dadosAtividade,
                      "captura_pombos_quantidade",
                    )}
                    onChange={(value) =>
                      setActivity("captura_pombos_quantidade", value)
                    }
                  />
                  <Field
                    label="Observação"
                    as="textarea"
                    rows="3"
                    value={valueOf(
                      form.dadosAtividade,
                      "captura_pombos_observacao",
                    )}
                    onChange={(value) =>
                      setActivity("captura_pombos_observacao", value)
                    }
                  />
                </>
              )}
              {sectionName === "Serviços Gerais" && (
                <Field
                  label="Observação do serviço"
                  as="textarea"
                  rows="4"
                  value={valueOf(
                    form.dadosAtividade,
                    "servicos_gerais_observacao",
                  )}
                  onChange={(value) =>
                    setActivity("servicos_gerais_observacao", value)
                  }
                />
              )}
            </div>
            {sectionName === "Captura de ninhos" && (
              <RepeatableNestFields
                values={repeatableValues[sectionName] || [{}]}
                onChange={(items) =>
                  setRepeatableValues({
                    ...repeatableValues,
                    [sectionName]: items,
                  })
                }
              />
            )}
            {sectionName === "Isca roedores - Ratol / GS" && (
              <RepeatableRodentFields
                values={repeatableValues[sectionName] || [{}]}
                onChange={(items) =>
                  setRepeatableValues({
                    ...repeatableValues,
                    [sectionName]: items,
                  })
                }
              />
            )}
            {trapRows.length > 0 && (
              <RepeatableTrapFields
                sectionName={sectionName}
                rows={trapRows}
                values={repeatableValues[sectionName] || [{}]}
                onChange={(items) =>
                  setRepeatableValues({
                    ...repeatableValues,
                    [sectionName]: items,
                  })
                }
              />
            )}
          </FormSection>
        )}
        {controle && (
          <FormSection number="04" title="Evidências fotográficas">
            <ImageDropzone
              title="Evidências fotográficas"
              onFiles={(arquivos) =>
                setFiles((current) => [...current, ...arquivos])
              }
            />
            {files.length > 0 && (
              <>
                <p className="muted file-count">
                  {files.length} foto{files.length !== 1 ? "s" : ""} selecionada
                  {files.length !== 1 ? "s" : ""}
                </p>
                <div className="file-list">
                  {files.map((file, index) => (
                    <div
                      className="file-list-item"
                      key={fileKey(file, index)}
                    >
                      <SelectedPhotoPreview file={file} index={index} />
                      <div className="file-list-meta">
                        <span>
                          {index + 1}. {file.name}
                        </span>
                        <small>Foto selecionada</small>
                      </div>
                      <div className="file-order-actions">
                        <button
                          type="button"
                          onClick={() => moveFile(index, -1)}
                          disabled={index === 0}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveFile(index, 1)}
                          disabled={index === files.length - 1}
                        >
                          ↓
                        </button>
                        <button type="button" onClick={() => removeFile(index)}>
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {uploadProgress && (
              <div className="notice">
                Enviando fotos: {uploadProgress.done}/{uploadProgress.total}
              </div>
            )}
          </FormSection>
        )}
        {error && <div className="error">{error}</div>}
        <div className="form-actions form-actions-sticky">
          <button
            type="button"
            className="secondary"
            onClick={() => navigate("/")}
          >
            Cancelar
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Salvando relatório…" : "Salvar relatório"}
          </button>
        </div>
      </form>
    </Layout>
  );
}
