import { cn } from "../../lib/cn";
import { HINT_CLASS, LABEL_CLASS } from "../../styles/uiClasses";
import { ChipListEditor, InfoTip } from "../ui";
import { isEmail, TIPOS_CONTROLE_OPCOES } from "./adminUtils";

const EMAIL_TOOLTIP =
  "Quando um relatório deste tipo é criado para esta empresa, um e-mail automático (Amazon SES) é enviado para cada destinatário.";

/**
 * Per control type e-mail recipients. Pure draft editor: changes go to
 * `onChange` and are persisted by the company form's "Salvar".
 * @param {object} props
 * @param {Record<string, string[]>} props.value - `notificacoesEmail`
 * @param {(next: Record<string, string[]>) => void} props.onChange
 * @param {string[]} [props.tipos] - control types (defaults to the catalog list)
 * @param {boolean} [props.disabled]
 */
export function NotificationRecipients({ value = {}, onChange, tipos = TIPOS_CONTROLE_OPCOES, disabled = false }) {
  const total = tipos.reduce((sum, tipo) => sum + (value[tipo]?.length || 0), 0);
  const setTipo = (tipo, emails) => onChange({ ...value, [tipo]: emails });

  return (
    <section className="grid gap-3" aria-labelledby="notificacoes-titulo">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="notificacoes-titulo" className={cn(LABEL_CLASS, "inline-flex items-center gap-1 text-sm text-label")}>
          Notificações por e-mail
          <InfoTip content={EMAIL_TOOLTIP} label="Como funcionam as notificações?" />
        </h3>
        <span className="rounded-full bg-control-muted px-2 py-0.5 text-[11px] font-extrabold text-secondary-label">
          {tipos.length} tipos · {total} destinatário{total !== 1 ? "s" : ""}
        </span>
      </div>
      <p className={HINT_CLASS}>
        Ao criar um relatório do tipo abaixo, o SES envia automaticamente para os e-mails cadastrados. As mudanças só valem depois de salvar a empresa.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {tipos.map((tipo) => {
          const emails = value[tipo] || [];
          return (
            <ChipListEditor
              key={tipo}
              label={tipo}
              items={emails}
              inputType="email"
              placeholder="email@cliente.com"
              emptyText="Sem destinatários para este tipo."
              duplicateMessage="Este e-mail já está na lista."
              disabled={disabled}
              validate={(email) => (isEmail(email) ? null : "Informe um e-mail válido (ex.: nome@cliente.com).")}
              onAdd={(email) => setTipo(tipo, [...emails, email.toLowerCase()])}
              onRemove={(_, index) => setTipo(tipo, emails.filter((__, itemIndex) => itemIndex !== index))}
            />
          );
        })}
      </div>
    </section>
  );
}
