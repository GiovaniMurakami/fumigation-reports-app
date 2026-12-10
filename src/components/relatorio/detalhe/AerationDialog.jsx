import { useState } from "react";
import { isFumigacao } from "../../../domain/relatorio";
import { useAtualizarRelatorio, useUploadFotos } from "../../../hooks";
import { ERROR_TEXT_CLASS, HINT_CLASS, LABEL_CLASS, REQUIRED_MARK_CLASS } from "../../../styles/uiClasses";
import { dateToIso, nowDateTimeInputValue } from "../../../utils/dateTime";
import { montarDadosAeracao, relatorioEstaAerado } from "../../../utils/reportAccess";
import { Button, DateField, Dialog, InfoTip, InlineAlert, useToast } from "../../ui";
import { EvidenceEditor } from "../evidencias";
import { AERACAO_TOOLTIP } from "./reportDetailUtils";

const sameFiles = (items, files) =>
  items.length === files.length && files.every((file) => items.some((item) => item.file === file));

function AerationForm({ item, onBusyChange, onCancel, onDone }) {
  const { toast } = useToast();
  const uploader = useUploadFotos();
  const atualizar = useAtualizarRelatorio();
  const [data, setData] = useState(nowDateTimeInputValue);
  const [files, setFiles] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const setBusy = (value) => {
    setSaving(value);
    onBusyChange(value);
  };

  const changeFiles = (next) => {
    setFiles(next);
    if (next.length) setFieldErrors((current) => ({ ...current, fotos: undefined }));
  };

  /**
   * Uploads once per selection; a retry only re-sends the files that failed.
   * Resolved photos follow the current (possibly reordered) `files` order.
   */
  const ensureUploaded = async () => {
    const snapshot = uploader.items;
    if (!sameFiles(snapshot, files)) return uploader.upload(files);
    const result = snapshot.every((entry) => entry.status === "done")
      ? { ok: true, fotos: snapshot.map((entry) => entry.result), failed: 0 }
      : await uploader.retryFailed();
    if (!result.ok) return result;
    return { ...result, fotos: files.map((file) => result.fotos[snapshot.findIndex((entry) => entry.file === file)]) };
  };

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!isFumigacao(item.tipoControle) || relatorioEstaAerado(item.dados)) return;
    const dataIso = dateToIso(data);
    const errors = {};
    if (!dataIso) errors.data = "Informe a data e hora da aeração.";
    if (!files.length) errors.fotos = "Anexe ao menos uma foto da aeração.";
    setFieldErrors(errors);
    if (errors.data || errors.fotos) return;

    setBusy(true);
    setError("");
    try {
      const result = await ensureUploaded();
      if (!result.ok) {
        setError(`${result.failed} de ${files.length} foto(s) não foram enviadas. Confira a conexão e clique em "Confirmar aeração" para tentar de novo.`);
        return;
      }
      const updated = await atualizar.mutateAsync({
        id: item.id,
        body: {
          dados: montarDadosAeracao(item.dados, dataIso),
          fotos: [...(item.fotos || []), ...result.fotos],
        },
      });
      toast("Aeração registrada.", "ok");
      onDone(updated);
    } catch (err) {
      setError(err?.message || "Não foi possível registrar a aeração.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Registrar aeração" className="grid gap-5">
      <DateField
        label="Data e hora da aeração"
        withTime
        showNow
        required
        value={data}
        onChange={(value) => {
          setData(value);
          if (fieldErrors.data) setFieldErrors((current) => ({ ...current, data: undefined }));
        }}
        disabled={saving}
        error={fieldErrors.data}
        hint="Preenchida com o momento atual; ajuste se a aeração foi feita antes."
      />
      <div className="grid gap-2" data-field="aeracao-fotos">
        <span id="aeracao-fotos-label" className={LABEL_CLASS}>
          Fotos da aeração
          <span aria-hidden="true" className={REQUIRED_MARK_CLASS}>*</span>
        </span>
        <EvidenceEditor
          files={files}
          onFilesChange={changeFiles}
          uploadState={uploader}
          disabled={saving}
          title="Adicionar fotos"
        />
        {fieldErrors.fotos ? (
          <p role="alert" className={ERROR_TEXT_CLASS}>{fieldErrors.fotos}</p>
        ) : !files.length ? (
          <p className={HINT_CLASS}>Pelo menos uma foto é obrigatória como evidência.</p>
        ) : null}
      </div>
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      <div className="-mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-separator bg-surface-muted/60 px-5 py-4 sm:-mx-6 sm:flex-row sm:justify-end sm:px-6">
        <Button variant="secondary" disabled={saving} onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={saving} loadingText="Registrando…">Confirmar aeração</Button>
      </div>
    </form>
  );
}

/**
 * Registers the aeration of a Fumigação report: date/time (defaults to now) +
 * required photos. Photos are uploaded with `useUploadFotos`, then the report is
 * PATCHed with `{ dados: montarDadosAeracao(dados, data), fotos: [...fotos, ...novas] }`.
 * Errors stay inside the dialog; it cannot be dismissed while saving.
 * @param {object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {object} props.item - the report
 * @param {(updated: object) => void} [props.onSuccess]
 */
export function AerationDialog({ open, onOpenChange, item, onSuccess }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      dismissible={!busy}
      title={(
        <span className="inline-flex items-center gap-1.5">
          Registrar aeração
          <InfoTip content={AERACAO_TOOLTIP} label="O que é aeração?" />
        </span>
      )}
      description={`Fumigação${item?.numeroOs ? ` · O.S. ${item.numeroOs}` : ""}`}
    >
      <AerationForm
        item={item}
        onBusyChange={setBusy}
        onCancel={() => onOpenChange(false)}
        onDone={(updated) => {
          setBusy(false);
          onOpenChange(false);
          onSuccess?.(updated);
        }}
      />
    </Dialog>
  );
}
