import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import {
  activitySectionTitle,
  changeEmpresa,
  changeTipoControle,
  createInitialValues,
  getIdentificacaoFields,
  getReportWarnings,
  isCarregamento,
  isPatchEmpty,
  TIPOS_CONTROLE,
  toPatchPayload,
  validateReport,
} from "../../../domain/relatorio";
import {
  useCadastrosGlobais,
  useClientes,
  useDraft,
  useEmpresas,
  useFuncionarios,
  useUploadFotos,
} from "../../../hooks";
import { DRAFT_PREFIX, userDraftKey } from "../../../hooks/useDraft";
import { focusField, prefersReducedMotion } from "../../../lib/focus";
import { nowDateTimeInputValue } from "../../../utils/dateTime";
import { Button, ConfirmDialog, ErrorSummary, FormProgress, FormSection, InlineAlert, useToast } from "../../ui";
import { EvidenceEditor } from "../evidencias";
import {
  effectiveValues,
  hasActivityData,
  hasUserContent,
  mapApiErrors,
  orderErrors,
  SECTION_IDS,
  sectionStatuses,
  withoutFieldErrors,
} from "./formHelpers";
import { LeaveConfirmDialog, LeaveGuard } from "./LeaveGuard";
import { contextDefaults, contextKey, readPreferences, rememberContext, savePreferences } from "./preferences";
import { ReportIdentification } from "./ReportIdentification";
import { ServiceFields } from "./ServiceFields";
import { SignaturePicker } from "./SignaturePicker";

const EMPTY = [];
const CONTEXT_FIELD_IDS = ["realizadoPor", "unidadeCliente", "areaSetor"];

function singleEmpresa(usuario) {
  const empresas = [
    ...new Set([
      ...(Array.isArray(usuario?.empresas) ? usuario.empresas : []),
      usuario?.empresa,
    ].map((empresa) => (typeof empresa === "string" ? empresa.trim() : "")).filter(Boolean)),
  ];
  return empresas.length === 1 ? empresas[0] : "";
}

function createDefaults(lockedEmpresa, userId) {
  const prefs = readPreferences(userId);
  const tipoControle = TIPOS_CONTROLE.includes(prefs.tipoControle) ? prefs.tipoControle : "";
  const values = createInitialValues({ empresa: lockedEmpresa || prefs.empresa, tipoControle });
  values.dataTratamento = nowDateTimeInputValue();
  return values;
}

function readDraft(key, isMeaningful) {
  try {
    const parsed = JSON.parse(localStorage.getItem(`${DRAFT_PREFIX}${key}`) || "null");
    return parsed?.value && typeof parsed.value === "object" && isMeaningful(parsed.value) ? parsed : null;
  } catch {
    return null;
  }
}

const formatSavedAt = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

const names = (list) => list.map((item) => item?.nome).filter(Boolean);

/**
 * Create/edit form for a report.
 *
 * Owns the form state (autosaved draft), validation, photo selection and upload;
 * the page provides the request through `onSubmit`.
 *
 * @param {object} props
 * @param {"create"|"edit"} [props.mode="create"]
 * @param {Record<string, any>} [props.initialValues] - edit: `fromReport(report)`; create: defaults are built when omitted
 * @param {object} [props.originalReport] - edit: report as loaded (baseline for the PATCH diff)
 * @param {string} props.draftKey - localStorage draft key (one per mode/report; scoped by user id here)
 * @param {(values: Record<string, any>, extra: { fotos: object[] }) => Promise<any>} props.onSubmit -
 *   called with valid values (effective empresa applied) and the uploaded photo descriptors
 * @param {(result: any) => void} [props.onSubmitted] - after `onSubmit` resolved and the draft was cleared
 * @param {() => void} [props.onCancel] - "Cancelar" (asks first when there are unsaved changes)
 * @param {string} [props.submitLabel]
 * @param {{ current: { requestLeave: (proceed: () => void) => void } | null }} [props.ref] -
 *   `requestLeave` runs `proceed` right away or after confirming discarding unsaved changes
 */
export function ReportForm({
  ref,
  mode = "create",
  initialValues,
  originalReport,
  draftKey,
  onSubmit,
  onSubmitted,
  onCancel,
  submitLabel,
}) {
  const isEdit = mode === "edit";
  const { toast } = useToast();
  const session = useAuth();
  const lockedEmpresa = singleEmpresa(session?.auth?.usuario);
  const userId = session?.auth?.usuario?.id;
  const scopedDraftKey = userDraftKey(userId, draftKey);
  const [original] = useState(() => originalReport ?? null);
  const [baseline] = useState(() => initialValues ?? createDefaults(lockedEmpresa, userId));
  const [restoredDraft] = useState(() => readDraft(scopedDraftKey, (value) => (
    isEdit ? Boolean(original) && !isPatchEmpty(toPatchPayload(value, original), original) : hasUserContent(value)
  )));
  const [draftAlert, setDraftAlert] = useState(Boolean(restoredDraft));
  const draft = useDraft(scopedDraftKey, baseline, { autoRestore: Boolean(restoredDraft) });
  const { value: values, setValue: setValues } = draft;
  const effective = useMemo(() => effectiveValues(values, isEdit ? "" : lockedEmpresa), [values, isEdit, lockedEmpresa]);
  const tipo = effective.tipoControle;

  const empresasQuery = useEmpresas();
  const funcionariosQuery = useFuncionarios();
  const clientesQuery = useClientes();
  const globaisQuery = useCadastrosGlobais();
  const empresas = empresasQuery.data ?? EMPTY;
  const tecnicos = useMemo(() => names(funcionariosQuery.data ?? EMPTY), [funcionariosQuery.data]);
  const clientes = useMemo(() => names(clientesQuery.data ?? EMPTY), [clientesQuery.data]);

  const [files, setFiles] = useState([]);
  const uploads = useUploadFotos({ concurrency: 4 });
  const uploadedFilesRef = useRef(null);

  const [submitCount, setSubmitCount] = useState(0);
  const [apiErrors, setApiErrors] = useState({});
  const [generalErrors, setGeneralErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [pendingTipo, setPendingTipo] = useState(null);
  const [leaveAction, setLeaveAction] = useState(null);
  const bypassLeaveRef = useRef(false);

  const liveErrors = useMemo(() => validateReport(effective), [effective]);
  const shownErrors = useMemo(
    () => (submitCount > 0 ? { ...apiErrors, ...liveErrors } : apiErrors),
    [submitCount, apiErrors, liveErrors],
  );
  const orderedErrors = useMemo(() => orderErrors(shownErrors, effective), [shownErrors, effective]);
  const warnings = useMemo(() => getReportWarnings(effective), [effective]);

  const isDirty = useMemo(() => {
    if (files.length) return true;
    if (isEdit) return Boolean(original) && !isPatchEmpty(toPatchPayload(values, original), original);
    return hasUserContent(values);
  }, [files.length, isEdit, original, values]);

  const optionsReady = empresasQuery.isSuccess && funcionariosQuery.isSuccess;
  const prefilledFor = useRef(null);
  useEffect(() => {
    if (isEdit || !optionsReady) return;
    const key = contextKey(effective.empresa, effective.tipoControle);
    if (prefilledFor.current === key) return;
    prefilledFor.current = key;
    if (!lockedEmpresa && !restoredDraft && effective.empresa && !empresas.some((item) => item.nome === effective.empresa)) {
      setValues((current) => changeEmpresa(current, ""));
      return;
    }
    if (!effective.empresa || !effective.tipoControle || isCarregamento(effective.tipoControle)) return;
    const empresa = empresas.find((item) => item.nome === effective.empresa);
    const visible = new Set(getIdentificacaoFields(effective.tipoControle).map((field) => field.id));
    const patch = contextDefaults(userId, effective, {
      realizadoPor: tecnicos,
      unidadeCliente: empresa?.unidades || [],
      areaSetor: empresa?.areasSetores || [],
    });
    const entries = Object.entries(patch).filter(([id]) => visible.has(id) && CONTEXT_FIELD_IDS.includes(id));
    if (!entries.length) return;
    setValues((current) => ({
      ...current,
      ...Object.fromEntries(entries.filter(([id]) => !current[id])),
    }));
  }, [isEdit, optionsReady, effective, empresas, tecnicos, lockedEmpresa, restoredDraft, setValues, userId]);

  const clearFieldError = useCallback((id) => {
    setApiErrors((current) => withoutFieldErrors(current, id));
  }, []);

  const setField = useCallback((id, next) => {
    setValues((current) => ({ ...current, [id]: typeof next === "function" ? next(current[id]) : next }));
    clearFieldError(id);
  }, [setValues, clearFieldError]);

  const patchValues = useCallback((patch) => {
    setValues((current) => ({ ...current, ...patch }));
    Object.keys(patch).forEach(clearFieldError);
  }, [setValues, clearFieldError]);

  const handleEmpresaChange = (empresa) => {
    if (empresa === values.empresa) return;
    setValues((current) => changeEmpresa(current, empresa));
    ["empresa", "unidadeCliente", "areaSetor", "assinaturaIds"].forEach(clearFieldError);
    if (!isEdit) savePreferences(userId, { empresa });
  };

  const applyTipo = (next) => {
    setValues((current) => changeTipoControle(current, next));
    setApiErrors({});
    setPendingTipo(null);
    if (!isEdit) savePreferences(userId, { tipoControle: next });
    window.requestAnimationFrame?.(() => {
      document.getElementById(SECTION_IDS.identificacao)?.scrollIntoView?.({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    });
  };

  const handleTipoChange = (next) => {
    if (next === values.tipoControle) return;
    if (hasActivityData(values)) setPendingTipo(next);
    else applyTipo(next);
  };

  const handleFilesChange = (next) => {
    setFiles(next);
    if (uploads.items.length && !uploads.isUploading) uploads.reset();
    uploadedFilesRef.current = null;
  };

  const requestLeave = useCallback((proceed) => {
    if (!proceed) return;
    if (!isDirty) {
      bypassLeaveRef.current = true;
      proceed();
      return;
    }
    setLeaveAction(() => proceed);
  }, [isDirty]);

  useImperativeHandle(ref, () => ({ requestLeave }), [requestLeave]);

  const focusFirst = (errors) => {
    const first = orderErrors(errors, effective)[0];
    if (!first) return;
    window.requestAnimationFrame(() => focusField(first.id));
  };

  async function uploadSelected() {
    if (!files.length) return { ok: true, fotos: [] };
    const sameSelection = uploadedFilesRef.current === files && uploads.items.length > 0;
    uploadedFilesRef.current = files;
    return sameSelection ? uploads.retryFailed() : uploads.upload(files);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const errors = validateReport(effective);
    setSubmitCount((count) => count + 1);
    setApiErrors({});
    setGeneralErrors([]);
    if (Object.keys(errors).length) {
      focusFirst(errors);
      return;
    }
    setSubmitting(true);
    try {
      const upload = await uploadSelected();
      if (!upload.ok) {
        const message = `${upload.failed} ${upload.failed === 1 ? "foto não foi enviada" : "fotos não foram enviadas"}. Reenvie as que falharam ou remova-as para salvar.`;
        setGeneralErrors([message]);
        toast(message, "erro");
        return;
      }
      const result = await onSubmit(effective, { fotos: upload.fotos });
      if (!isEdit) rememberContext(userId, effective);
      bypassLeaveRef.current = true;
      draft.clear();
      setDraftAlert(false);
      onSubmitted?.(result);
    } catch (error) {
      const { fieldErrors, general } = mapApiErrors(error?.erros, effective);
      const hasFieldErrors = Object.keys(fieldErrors).length > 0;
      setApiErrors(fieldErrors);
      setGeneralErrors(general.length ? general : hasFieldErrors ? [] : [error?.message || "Não foi possível salvar o relatório."]);
      toast(error?.message || "Não foi possível salvar o relatório.", "erro");
      if (hasFieldErrors) focusFirst(fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  const discardDraft = () => {
    draft.clear();
    setDraftAlert(false);
    setSubmitCount(0);
    setApiErrors({});
    setGeneralErrors([]);
  };

  const existingFotos = Array.isArray(values.fotos) ? values.fotos : EMPTY;
  const statuses = sectionStatuses(effective, {
    liveErrors,
    shownErrors,
    photoCount: files.length + (isEdit ? existingFotos.length : 0),
  });
  const sections = [
    { id: SECTION_IDS.base, number: "01", title: "Empresa e controle" },
    { id: SECTION_IDS.identificacao, number: "02", title: "Identificação" },
    { id: SECTION_IDS.servico, number: "03", title: tipo ? activitySectionTitle(tipo) : "Dados do serviço" },
    { id: SECTION_IDS.evidencias, number: "04", title: "Evidências fotográficas" },
  ].map((section) => ({ ...section, status: statuses[section.id] }));

  const { progress } = uploads;
  const statusText = uploads.isUploading
    ? `Enviando fotos: ${progress.done}/${progress.total}`
    : isDirty
      ? "Alterações não salvas · rascunho salvo neste navegador"
      : isEdit ? "Nenhuma alteração" : "";
  const disabled = submitting;

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={submitting || undefined} className="grid gap-6 lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start">
      <FormProgress
        sections={sections}
        onNavigate={(id) => {
          if (!tipo && id !== SECTION_IDS.base) focusField("tipoControle");
        }}
        className="lg:self-start"
      />
      <div className="grid min-w-0 gap-5">
        {draftAlert && restoredDraft ? (
          <InlineAlert
            tone="info"
            title="Rascunho restaurado"
            action={<Button variant="ghost" size="sm" onClick={discardDraft}>Descartar</Button>}
          >
            Recuperamos o que você preencheu{formatSavedAt(restoredDraft.savedAt) ? ` em ${formatSavedAt(restoredDraft.savedAt)}` : ""}.
            {" "}Fotos não ficam no rascunho: anexe-as novamente.
          </InlineAlert>
        ) : null}
        {submitCount > 0 && orderedErrors.length ? <ErrorSummary errors={orderedErrors} focusKey={submitCount} /> : null}
        {generalErrors.length ? (
          <InlineAlert tone="error" live title="Não foi possível salvar">
            {generalErrors.map((message) => <p key={message}>{message}</p>)}
          </InlineAlert>
        ) : null}

        <FormSection id={SECTION_IDS.base} number="01" title="Empresa e controle" status={statuses[SECTION_IDS.base]}>
          <ReportIdentification
            part="base"
            mode={mode}
            values={effective}
            errors={shownErrors}
            empresas={empresas}
            lockedEmpresa={lockedEmpresa ? effective.empresa : ""}
            loading={empresasQuery.isPending}
            onEmpresaChange={handleEmpresaChange}
            onTipoChange={handleTipoChange}
            disabled={disabled}
          />
        </FormSection>

        {tipo ? (
          <>
            <FormSection id={SECTION_IDS.identificacao} number="02" title="Identificação" status={statuses[SECTION_IDS.identificacao]}>
              <ReportIdentification
                part="details"
                mode={mode}
                values={effective}
                errors={shownErrors}
                empresas={empresas}
                tecnicos={tecnicos}
                loading={funcionariosQuery.isPending}
                onFieldChange={setField}
                disabled={disabled}
              />
              <SignaturePicker
                assinaturas={globaisQuery.data?.assinaturas ?? EMPTY}
                loading={globaisQuery.isPending}
                value={values.assinaturaIds}
                onChange={(ids) => setField("assinaturaIds", ids)}
                disabled={disabled}
              />
            </FormSection>
            <FormSection
              key={tipo}
              id={SECTION_IDS.servico}
              number="03"
              title={activitySectionTitle(tipo)}
              status={statuses[SECTION_IDS.servico]}
            >
              <ServiceFields
                tipo={tipo}
                values={values}
                errors={shownErrors}
                warnings={warnings}
                onFieldChange={setField}
                onPatch={patchValues}
                clientes={clientes}
                allowCustom={isEdit}
                disabled={disabled}
              />
            </FormSection>
            <FormSection
              id={SECTION_IDS.evidencias}
              number="04"
              title="Evidências fotográficas"
              description="JPG, PNG ou WebP (ou um ZIP com elas), até 10 MB cada. As fotos são otimizadas antes do envio."
              status={statuses[SECTION_IDS.evidencias]}
            >
              <EvidenceEditor
                existing={isEdit ? existingFotos : undefined}
                onExistingChange={(fotos) => setField("fotos", fotos)}
                files={files}
                onFilesChange={handleFilesChange}
                uploadState={uploads}
                disabled={disabled}
              />
            </FormSection>
          </>
        ) : null}

        <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-separator bg-sticky px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-lg sm:border sm:shadow-card">
          <p aria-live="polite" className="min-w-0 flex-1 text-sm text-secondary-label">{statusText}</p>
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" disabled={submitting} onClick={() => requestLeave(onCancel)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={submitting}
              loadingText={uploads.isUploading ? `Enviando fotos ${progress.done}/${progress.total}…` : "Salvando…"}
            >
              {submitLabel ?? (isEdit ? "Salvar alterações" : "Salvar relatório")}
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={pendingTipo != null}
        onOpenChange={(open) => { if (!open) setPendingTipo(null); }}
        title="Trocar o controle?"
        description={`Os dados do serviço preenchidos para “${values.tipoControle}” serão apagados.`}
        confirmLabel="Trocar e apagar"
        tone="danger"
        onConfirm={() => applyTipo(pendingTipo)}
      />
      <LeaveConfirmDialog
        open={leaveAction != null}
        onOpenChange={(open) => { if (!open) setLeaveAction(null); }}
        onConfirm={() => {
          const proceed = leaveAction;
          setLeaveAction(null);
          bypassLeaveRef.current = true;
          proceed?.();
        }}
      />
      <LeaveGuard when={isDirty && !submitting} bypassRef={bypassLeaveRef} />
    </form>
  );
}
