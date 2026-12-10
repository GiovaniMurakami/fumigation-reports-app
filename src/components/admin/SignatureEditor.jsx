import { Check, ImagePlus, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/cn";
import { apiBaseUrl } from "../../services/httpClient";
import { upload as uploadArquivo } from "../../services/uploadApi";
import { CARD_CLASS, FOCUS_RING, HINT_CLASS, SECTION_TITLE_CLASS } from "../../styles/uiClasses";
import { Button, ConfirmDialog, FormField, IconButton, InfoTip, InlineAlert, Skeleton, Spinner } from "../ui";
import { nomeArquivo } from "./adminUtils";

const NOME_MIN = 2;
const NOME_ERROR = "Informe um nome com pelo menos 2 caracteres.";
const SIGNATURE_ACCEPT = "image/jpeg,image/png,image/webp";
const previewUrl = (url) => (url ? `${apiBaseUrl}/imagens/proxy?url=${encodeURIComponent(url)}` : "");
const signatureKey = (assinatura, index) => assinatura.chave || assinatura.url || `assinatura-${index}`;
const trimmed = (assinatura) => ({ ...assinatura, nome: (assinatura.nome || "").trim(), cargo: (assinatura.cargo || "").trim() });

function SignatureRow({ assinatura, index, locked, savingThis, onSave, onRemove }) {
  const [draft, setDraft] = useState(null);
  const [touched, setTouched] = useState(false);
  const value = draft || { nome: assinatura.nome || "", cargo: assinatura.cargo || "" };
  const dirty = Boolean(draft) && (value.nome.trim() !== (assinatura.nome || "") || value.cargo.trim() !== (assinatura.cargo || ""));
  const nomeError = value.nome.trim().length < NOME_MIN ? NOME_ERROR : "";
  const prefix = `assinatura-${index}`;

  const save = async () => {
    setTouched(true);
    if (nomeError || !dirty || locked) return;
    const ok = await onSave(index, value);
    if (ok) {
      setDraft(null);
      setTouched(false);
    }
  };

  const status = savingThis
    ? <span className="inline-flex items-center gap-1.5 text-xs text-secondary-label"><Spinner size="sm" />Salvando…</span>
    : dirty
      ? <span className="text-xs font-semibold text-warning">Alterações não salvas</span>
      : <span className="inline-flex items-center gap-1 text-xs text-success"><Check aria-hidden="true" className="size-3.5" />Salvo</span>;

  return (
    <li className="grid animate-scale-in gap-3 rounded-md border border-separator bg-surface-muted p-3 motion-reduce:animate-none sm:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
      <div className="grid h-20 place-items-center overflow-hidden rounded-sm border border-separator bg-white p-1.5">
        {assinatura.url ? (
          <img src={previewUrl(assinatura.url)} alt={`Assinatura de ${assinatura.nome || "responsável"}`} className="max-h-full max-w-full object-contain" />
        ) : null}
      </div>
      <FormField
        id={`${prefix}-nome`}
        label="Nome"
        required
        value={value.nome}
        disabled={locked}
        onChange={(nome) => setDraft({ ...value, nome })}
        onBlur={() => setTouched(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void save();
          }
        }}
        error={touched ? nomeError : ""}
      />
      <FormField
        id={`${prefix}-cargo`}
        label="Cargo"
        value={value.cargo}
        disabled={locked}
        placeholder="Ex.: Responsável técnico"
        onChange={(cargo) => setDraft({ ...value, cargo })}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void save();
          }
        }}
      />
      <div className="flex items-center justify-between gap-2 sm:grid sm:justify-items-end sm:pt-6">
        <div aria-live="polite">{status}</div>
        <div className="flex gap-1">
          {dirty ? (
            <Button size="sm" iconLeft={<Save className="size-3.5" />} disabled={locked || Boolean(nomeError)} onClick={() => void save()}>
              Salvar
            </Button>
          ) : null}
          <IconButton
            label={`Remover assinatura de ${assinatura.nome || "responsável"}`}
            size="sm"
            disabled={locked}
            onClick={() => onRemove(index)}
            className="text-danger! hover:bg-danger-soft!"
          >
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      </div>
    </li>
  );
}

/**
 * PDF signatures (global registry). Upload names the signature after the file;
 * nome/cargo are edited per row with an explicit "Salvar"; removal asks for
 * confirmation. Only one write runs at a time (every control locks meanwhile).
 * @param {object} props
 * @param {Array<{ url: string, chave?: string, nome: string, cargo?: string }>} props.assinaturas
 * @param {(assinaturas: object[], message: string) => Promise<unknown>} props.save - persists the whole list
 * @param {boolean} [props.loading]
 * @param {(file: File) => Promise<object>} [props.uploader] - defaults to the S3 upload service
 */
export function SignatureEditor({ assinaturas = [], save, loading = false, uploader = uploadArquivo }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [removeIndex, setRemoveIndex] = useState(null);
  const locked = busy !== null;

  const persist = async (kind, next, message) => {
    if (next.some((assinatura) => assinatura.nome.length < NOME_MIN)) {
      setError(NOME_ERROR);
      setBusy(null);
      return false;
    }
    setBusy(kind);
    setError("");
    try {
      await save(next, message);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const addFile = async (file) => {
    if (!file || locked) return;
    setBusy("upload");
    setError("");
    let uploaded;
    try {
      uploaded = await uploader(file);
    } catch (err) {
      setError(err.message);
      setBusy(null);
      return;
    }
    await persist("upload", [...assinaturas.map(trimmed), { ...uploaded, nome: nomeArquivo(file), cargo: "" }], "Assinatura adicionada.");
  };

  const saveRow = (index, value) => {
    const next = assinaturas.map((assinatura, itemIndex) => trimmed(itemIndex === index ? { ...assinatura, ...value } : assinatura));
    return persist(index, next, "Assinatura atualizada.");
  };

  const confirmRemove = async () => {
    const assinatura = assinaturas[removeIndex];
    const next = assinaturas.filter((_, itemIndex) => itemIndex !== removeIndex).map(trimmed);
    const ok = await persist("remove", next, `Assinatura${assinatura?.nome ? ` de "${assinatura.nome}"` : ""} removida.`);
    if (ok) setRemoveIndex(null);
  };

  return (
    <section className={cn(CARD_CLASS, "grid content-start gap-4")} aria-busy={locked || undefined}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className={cn(SECTION_TITLE_CLASS, "inline-flex items-center gap-1.5")}>
            Assinaturas do PDF
            <InfoTip content="Imagens de assinatura que podem ser escolhidas ao criar um relatório e aparecem no rodapé do PDF." label="Sobre assinaturas" />
          </h2>
          <p className={HINT_CLASS}>{assinaturas.length} {assinaturas.length === 1 ? "assinatura" : "assinaturas"} · JPG, PNG ou WebP com fundo claro.</p>
        </div>
        <label className={cn("relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-4 text-sm font-semibold text-label shadow-xs hover:bg-surface-muted focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-tint-ring", locked && "pointer-events-none opacity-55")}>
          {busy === "upload" ? <Spinner size="sm" /> : <ImagePlus aria-hidden="true" className="size-4" />}
          {busy === "upload" ? "Enviando…" : "Adicionar assinatura"}
          <input
            type="file"
            accept={SIGNATURE_ACCEPT}
            disabled={locked}
            className={cn("absolute inset-0 cursor-pointer opacity-0", FOCUS_RING)}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void addFile(file);
            }}
          />
        </label>
      </div>
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      {loading ? (
        <Skeleton className="h-28 w-full rounded-md" />
      ) : assinaturas.length ? (
        <ul className="grid gap-2.5">
          {assinaturas.map((assinatura, index) => (
            <SignatureRow
              key={signatureKey(assinatura, index)}
              assinatura={assinatura}
              index={index}
              locked={locked}
              savingThis={busy === index}
              onSave={saveRow}
              onRemove={setRemoveIndex}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed border-line p-4 text-center text-sm text-secondary-label">Nenhuma assinatura cadastrada.</p>
      )}
      <ConfirmDialog
        open={removeIndex !== null}
        onOpenChange={(open) => { if (!open) setRemoveIndex(null); }}
        title="Remover assinatura?"
        description={`A assinatura${assinaturas[removeIndex]?.nome ? ` de "${assinaturas[removeIndex].nome}"` : ""} deixa de aparecer nos novos PDFs.`}
        confirmLabel="Remover"
        tone="danger"
        loading={busy === "remove"}
        onConfirm={confirmRemove}
      />
    </section>
  );
}
