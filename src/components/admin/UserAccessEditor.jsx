import { ShieldCheck, Trash2, UserCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useExcluirUsuario, useValidarUsuario } from "../../hooks";
import { cn } from "../../lib/cn";
import { CARD_CLASS, EYEBROW_CLASS, ERROR_TEXT_CLASS, FOCUS_RING, HINT_CLASS } from "../../styles/uiClasses";
import { Button, Checkbox, ConfirmDialog, IconButton, InfoTip, InlineAlert, Switch, Tooltip } from "../ui";
import { TIPOS_CONTROLE_OPCOES } from "./adminUtils";
import {
  accessPayload,
  draftFromUser,
  MESSAGES,
  PERMISSOES_TOOLTIP,
  ROLE_HINT,
  ROLE_LABEL,
  ROLE_ORDER,
  ROLE_TOOLTIP,
  ROLES_TODAS_EMPRESAS,
  sameAccess,
  validateAccess,
} from "./userAccess";

const LEGEND_CLASS = "mb-3 flex w-full items-center justify-between gap-3 text-[15px] font-semibold text-label";

function CheckboxGroup({ name, options, selected, onToggle, emptyText, invalid, describedBy }) {
  if (!options.length) return <p className={HINT_CLASS}>{emptyText}</p>;
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="group" aria-invalid={invalid || undefined} aria-describedby={describedBy}>
      {options.map((option) => {
        const checked = selected.includes(option.value);
        return (
          <Checkbox
            key={option.key}
            id={`${name}-${option.key}`}
            label={option.label}
            checked={checked}
            onCheckedChange={() => onToggle(option.value)}
            className={cn(
              "rounded-md border px-3 py-2.5 transition-colors duration-150",
              checked ? "border-tint/40 bg-tint-soft" : "border-separator bg-surface hover:bg-surface-muted",
            )}
          />
        );
      })}
    </div>
  );
}

/**
 * Access editor for one user: role, companies and report types, then
 * "Ativar usuário" / "Salvar alterações". Re-mount (`key`) per user.
 * @param {object} props
 * @param {object} props.user
 * @param {Array<{ id: string, nome: string }>} props.empresas
 * @param {string} [props.currentUserId] - the signed-in admin (cannot delete self)
 * @param {() => void} props.onClose
 * @param {(dirty: boolean) => void} [props.onDirtyChange]
 * @param {(message: string) => void} [props.onSaved]
 * @param {(message: string) => void} [props.onDeleted]
 * @param {string[]} [props.tipos] - report types (defaults to the catalog list)
 */
export function UserAccessEditor({ user, empresas = [], currentUserId, onClose, onDirtyChange, onSaved, onDeleted, tipos = TIPOS_CONTROLE_OPCOES }) {
  const validar = useValidarUsuario();
  const excluir = useExcluirUsuario();
  const [draft, setDraft] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const baseline = draftFromUser(user);
  const form = draft || baseline;
  const ativo = user.status === "ativo";
  const isSelf = user.id === currentUserId;
  const dirty = !sameAccess(form, baseline)
    || form.todosTipos !== baseline.todosTipos
    || (ROLES_TODAS_EMPRESAS.has(form.role) && form.todasEmpresas !== baseline.todasEmpresas);
  const errors = validateAccess(form);
  const showErrors = submitted || dirty;
  const busy = validar.isPending || excluir.isPending;
  const idPrefix = `user-${user.id}`;

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const update = (patch) => {
    setDraft((current) => ({ ...(current || baseline), ...patch }));
    setError("");
  };

  const toggle = (key, value) => {
    const atuais = form[key];
    update({ [key]: atuais.includes(value) ? atuais.filter((item) => item !== value) : [...atuais, value] });
  };

  async function submit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setError("");
    try {
      await validar.mutateAsync({ id: user.id, body: accessPayload(form) });
      setDraft(null);
      setSubmitted(false);
      onSaved?.(ativo ? "Acesso atualizado." : "Usuário ativado com o acesso definido.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    if (isSelf) {
      setError(MESSAGES.self);
      return;
    }
    setError("");
    try {
      const data = await excluir.mutateAsync(user.id);
      setConfirmDelete(false);
      onDeleted?.(data?.mensagem || (ativo ? "Usuário excluído." : "Cadastro recusado e usuário excluído."));
    } catch (err) {
      setConfirmDelete(false);
      setError(err.message);
    }
  }

  const empresasTodas = ROLES_TODAS_EMPRESAS.has(form.role) && form.todasEmpresas;
  const empresaOptions = empresas.map((empresa) => ({ key: empresa.id || empresa.nome, value: empresa.nome, label: empresa.nome }));
  const tipoOptions = tipos.map((tipo) => ({ key: tipo, value: tipo, label: tipo }));
  const empresasError = showErrors ? errors.empresas : "";
  const tiposError = showErrors ? errors.tiposControle : "";
  const deleteLabel = ativo ? "Excluir usuário" : "Recusar e excluir";

  return (
    <form noValidate onSubmit={submit} aria-labelledby={`${idPrefix}-title`} className={cn(CARD_CLASS, "grid gap-6")}>
      <div className="flex items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <p className={cn(EYEBROW_CLASS, "inline-flex items-center gap-1")}>
            {ativo ? "EDITAR ACESSO" : "LIBERAR ACESSO"}
            <InfoTip content={PERMISSOES_TOOLTIP} label="O que são permissões?" />
          </p>
          <h2 id={`${idPrefix}-title`} className="truncate font-display text-xl font-semibold text-label">{user.nome}</h2>
          <p className="truncate text-sm text-secondary-label">{user.email}</p>
        </div>
        <IconButton label="Fechar" onClick={onClose} disabled={busy}>
          <X className="size-5" />
        </IconButton>
      </div>

      <fieldset>
        <legend className={LEGEND_CLASS}>1. Permissão</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {ROLE_ORDER.map((role) => {
            const checked = form.role === role;
            return (
              <label
                key={role}
                className={cn(
                  "relative grid cursor-pointer gap-1 rounded-md border p-3 pr-9 transition-[border-color,background-color,box-shadow] duration-150 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-tint-ring",
                  checked ? "border-tint bg-tint-soft shadow-xs" : "border-separator bg-surface hover:border-line-strong",
                )}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-role`}
                  value={role}
                  checked={checked}
                  onChange={() => update({ role })}
                  className="sr-only"
                />
                <b className="text-sm font-semibold text-label">{ROLE_LABEL[role]}</b>
                <small className="text-xs leading-snug text-secondary-label">{ROLE_HINT[role]}</small>
                <span className="absolute right-2 top-2">
                  <InfoTip content={ROLE_TOOLTIP[role]} label={`Sobre o perfil ${ROLE_LABEL[role]}`} />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={LEGEND_CLASS}>
          <span>2. Empresas</span>
          {ROLES_TODAS_EMPRESAS.has(form.role) ? (
            <Switch
              label="Todas as empresas"
              checked={empresasTodas}
              onCheckedChange={(todas) => update({ todasEmpresas: todas })}
            />
          ) : null}
        </legend>
        <p className={cn(HINT_CLASS, "mb-3")}>
          {ROLES_TODAS_EMPRESAS.has(form.role)
            ? empresasTodas
              ? "Este usuário enxerga todas as empresas."
              : "Marque só as empresas que este usuário pode acessar."
            : "Leitura exige pelo menos uma empresa."}
        </p>
        {!empresasTodas ? (
          <CheckboxGroup
            name={`${idPrefix}-empresa`}
            options={empresaOptions}
            selected={form.empresas}
            onToggle={(value) => toggle("empresas", value)}
            emptyText="Cadastre empresas em Admin → Empresas."
            invalid={Boolean(empresasError)}
            describedBy={empresasError ? `${idPrefix}-empresas-error` : undefined}
          />
        ) : null}
        {empresasError ? <p id={`${idPrefix}-empresas-error`} role="alert" className={cn(ERROR_TEXT_CLASS, "mt-2")}>{empresasError}</p> : null}
      </fieldset>

      <fieldset>
        <legend className={LEGEND_CLASS}>
          <span>3. Relatórios que pode ver</span>
          <Switch label="Todos os relatórios" checked={form.todosTipos} onCheckedChange={(todos) => update({ todosTipos: todos })} />
        </legend>
        <p className={cn(HINT_CLASS, "mb-3")}>
          {form.todosTipos
            ? "Sem restrição: o usuário vê todos os tipos."
            : "Marque apenas os tipos que este usuário pode visualizar."}
        </p>
        {!form.todosTipos ? (
          <CheckboxGroup
            name={`${idPrefix}-tipo`}
            options={tipoOptions}
            selected={form.tiposControle}
            onToggle={(value) => toggle("tiposControle", value)}
            emptyText="Nenhum tipo disponível."
            invalid={Boolean(tiposError)}
            describedBy={tiposError ? `${idPrefix}-tipos-error` : undefined}
          />
        ) : null}
        {tiposError ? <p id={`${idPrefix}-tipos-error`} role="alert" className={cn(ERROR_TEXT_CLASS, "mt-2")}>{tiposError}</p> : null}
      </fieldset>

      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      {dirty ? (
        <InlineAlert tone="warning">Alterações não salvas.</InlineAlert>
      ) : ativo ? (
        <p className={HINT_CLASS}>Nenhuma alteração pendente: altere o acesso para salvar.</p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 border-t border-separator pt-4 sm:flex-row sm:items-center sm:justify-between">
        {isSelf ? (
          <Tooltip content={MESSAGES.self}>
            <span tabIndex={0} className={cn("inline-flex rounded-md", FOCUS_RING)} aria-label={`${deleteLabel} (indisponível: ${MESSAGES.self})`}>
              <Button variant="ghost" disabled aria-hidden="true" tabIndex={-1} iconLeft={<Trash2 className="size-4" />}>{deleteLabel}</Button>
            </span>
          </Tooltip>
        ) : (
          <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" disabled={busy} iconLeft={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
            {deleteLabel}
          </Button>
        )}
        <Button
          type="submit"
          loading={validar.isPending}
          loadingText="Salvando…"
          disabled={busy || (!dirty && ativo)}
          iconLeft={ativo ? <ShieldCheck className="size-4" /> : <UserCheck className="size-4" />}
        >
          {ativo ? "Salvar alterações" : "Ativar usuário"}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={ativo ? "Excluir usuário?" : "Recusar cadastro?"}
        description={ativo
          ? `Excluir o usuário ${user.nome} (${user.email})? Essa ação remove o acesso imediatamente.`
          : `Recusar o cadastro de ${user.nome}? O usuário será excluído e precisará se cadastrar de novo.`}
        confirmLabel={ativo ? "Excluir usuário" : "Recusar e excluir"}
        tone="danger"
        loading={excluir.isPending}
        onConfirm={remove}
      />
    </form>
  );
}
