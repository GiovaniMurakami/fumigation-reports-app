import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useSalvarEmpresa } from "../../hooks";
import { cn } from "../../lib/cn";
import { CARD_CLASS, HINT_CLASS, SECTION_TITLE_CLASS } from "../../styles/uiClasses";
import { Button, ChipListEditor, FormField, InlineAlert, useToast } from "../ui";
import { empresaPayload, empresaToDraft, sameEmpresaDraft } from "./adminUtils";
import { NotificationRecipients } from "./NotificationRecipients";

const NOME_OBRIGATORIO = "Informe o nome da empresa.";

/**
 * Company form with an explicit "Salvar empresa". Every change (name, units,
 * areas, notification e-mails) stays in a local draft until saved; the parent
 * should re-mount it (`key`) when switching companies.
 * @param {object} props
 * @param {object|null} props.empresa - null creates a new company
 * @param {(empresa: object|null) => void} [props.onSaved] - saved company from the API
 * @param {(dirty: boolean) => void} [props.onDirtyChange]
 */
export function CompanyEditor({ empresa, onSaved, onDirtyChange }) {
  const { toast } = useToast();
  const salvar = useSalvarEmpresa();
  const [baseline, setBaseline] = useState(() => empresaToDraft(empresa));
  const [draft, setDraft] = useState(baseline);
  const [nomeTocado, setNomeTocado] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const isNew = !empresa?.id;
  const dirty = !sameEmpresaDraft(draft, baseline);
  const nomeError = fieldErrors.nome || (nomeTocado && !draft.nome.trim() ? NOME_OBRIGATORIO : "");

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (patch) => {
    setDraft((current) => ({ ...current, ...patch }));
    setSaved(false);
    if (patch.nome !== undefined && fieldErrors.nome) setFieldErrors((current) => ({ ...current, nome: undefined }));
  };

  async function submit(event) {
    event.preventDefault();
    setNomeTocado(true);
    if (!draft.nome.trim()) return;
    setError("");
    setSaved(false);
    try {
      const payload = empresaPayload(draft);
      const data = await salvar.mutateAsync(isNew ? payload : { id: empresa.id, ...payload });
      const next = empresaToDraft(data?.empresa || payload);
      setBaseline(next);
      setDraft(next);
      setNomeTocado(false);
      setSaved(true);
      toast("Empresa salva.", "ok");
      onSaved?.(data?.empresa || null);
    } catch (err) {
      setError(err.message);
      if (err?.erros?.nome) setFieldErrors({ nome: [].concat(err.erros.nome).join(" ") });
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby="empresa-editor-titulo" className={cn(CARD_CLASS, "grid gap-5")}>
      <div className="grid gap-1">
        <h2 id="empresa-editor-titulo" className={SECTION_TITLE_CLASS}>{isNew ? "Nova empresa" : "Editar empresa"}</h2>
        <p className={HINT_CLASS}>Unidades e áreas aparecem no formulário de novo relatório desta empresa.</p>
      </div>
      <FormField
        label="Nome da empresa"
        required
        value={draft.nome}
        onChange={(nome) => update({ nome })}
        onBlur={() => setNomeTocado(true)}
        error={nomeError}
        disabled={salvar.isPending}
      />
      <div className="grid gap-3 md:grid-cols-2">
        <ChipListEditor
          label="Unidade / cliente"
          items={draft.unidades}
          placeholder="Ex.: Ingredion Balsa Nova"
          emptyText="Nenhuma unidade cadastrada."
          disabled={salvar.isPending}
          onAdd={(value) => update({ unidades: [...draft.unidades, value] })}
          onRemove={(_, index) => update({ unidades: draft.unidades.filter((__, itemIndex) => itemIndex !== index) })}
        />
        <ChipListEditor
          label="Área / setor"
          items={draft.areasSetores}
          placeholder="Ex.: Almoxarifado"
          emptyText="Nenhuma área cadastrada."
          disabled={salvar.isPending}
          onAdd={(value) => update({ areasSetores: [...draft.areasSetores, value] })}
          onRemove={(_, index) => update({ areasSetores: draft.areasSetores.filter((__, itemIndex) => itemIndex !== index) })}
        />
      </div>
      <NotificationRecipients
        value={draft.notificacoesEmail}
        onChange={(notificacoesEmail) => update({ notificacoesEmail })}
        disabled={salvar.isPending}
      />
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-lg border border-separator bg-surface-translucent p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          {dirty ? (
            <InlineAlert tone="warning" className="py-2">Alterações não salvas. Clique em “Salvar empresa” para aplicar.</InlineAlert>
          ) : saved ? (
            <InlineAlert tone="success" live className="py-2">Empresa salva.</InlineAlert>
          ) : (
            <p className={HINT_CLASS}>{isNew ? "Preencha o nome e salve para criar a empresa." : "Nenhuma alteração pendente."}</p>
          )}
        </div>
        <div className="flex gap-2">
          {dirty && !isNew ? (
            <Button variant="ghost" disabled={salvar.isPending} onClick={() => { setDraft(baseline); setNomeTocado(false); setFieldErrors({}); }}>
              Descartar
            </Button>
          ) : null}
          <Button type="submit" loading={salvar.isPending} loadingText="Salvando…" disabled={!dirty && !isNew} iconLeft={<Save className="size-4" />}>
            Salvar empresa
          </Button>
        </div>
      </div>
    </form>
  );
}
