import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "../../lib/cn";
import { CARD_CLASS, FOCUS_RING, INPUT_CLASS, LABEL_CLASS } from "../../styles/uiClasses";
import { empresasUsuario, resumoEmpresas, resumoTipos, ROLE_LABEL, tiposUsuario } from "./userAccess";

function UserButton({ user, active, isSelf, onSelect }) {
  const role = user.role || "leitor";
  const ativo = user.status === "ativo";
  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={() => onSelect(user)}
      className={cn(
        "flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors duration-150",
        active ? "border-tint/40 bg-tint-soft" : "border-separator bg-surface hover:bg-surface-muted",
        !ativo && !active && "border-warning/30",
        FOCUS_RING,
      )}
    >
      <span aria-hidden="true" className={cn("grid size-10 shrink-0 place-items-center rounded-md font-display text-base font-bold", active ? "bg-tint text-on-tint" : "bg-surface-muted text-secondary-label")}>
        {user.nome?.slice(0, 1).toUpperCase() || "U"}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-center justify-between gap-2">
          <b className="truncate text-sm font-semibold text-label">
            {user.nome}
            {isSelf ? <span className="ml-1 font-normal text-secondary-label">(você)</span> : null}
          </b>
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", ativo ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
            {ativo ? "Ativo" : "Aguardando"}
          </span>
        </span>
        <span className="truncate text-xs text-secondary-label">{user.email}</span>
        <span className="mt-1 flex flex-wrap gap-1">
          {[ROLE_LABEL[role] || role, resumoEmpresas(role, empresasUsuario(user)), resumoTipos(tiposUsuario(user))].map((text) => (
            <span key={text} className="rounded-sm bg-fill px-1.5 py-0.5 text-[11px] font-semibold text-secondary-label">{text}</span>
          ))}
        </span>
      </span>
    </button>
  );
}

function Group({ title, count, children }) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-label">{title}</h2>
        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-secondary-label" aria-label={`${count} usuários`}>{count}</span>
      </div>
      {children}
    </div>
  );
}

/**
 * Searchable user list split into "Aguardando liberação" and "Usuários ativos".
 * @param {object} props
 * @param {object[]} props.users
 * @param {string} props.selectedId
 * @param {(user: object) => void} props.onSelect
 * @param {string} [props.currentUserId]
 */
export function UserDirectory({ users = [], selectedId, onSelect, currentUserId }) {
  const [busca, setBusca] = useState("");
  const { pendentes, ativos } = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    const lista = !termo
      ? users
      : users.filter((user) =>
        [user.nome, user.email, ROLE_LABEL[user.role] || user.role, user.status]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("pt-BR")
          .includes(termo));
    return {
      pendentes: lista.filter((user) => user.status !== "ativo"),
      ativos: lista.filter((user) => user.status === "ativo"),
    };
  }, [users, busca]);

  const renderList = (list) => (
    <ul className="grid gap-2">
      {list.map((user) => (
        <li key={user.id}>
          <UserButton user={user} active={user.id === selectedId} isSelf={user.id === currentUserId} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );

  return (
    <section className={cn(CARD_CLASS, "grid content-start gap-5 p-4")} aria-label="Usuários">
      <label className="grid gap-1.5">
        <span className={LABEL_CLASS}>Buscar</span>
        <span className="relative block">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-tertiary-label" />
          <input
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Nome, e-mail ou permissão"
            className={cn(INPUT_CLASS, "pl-9")}
          />
        </span>
      </label>
      {pendentes.length > 0 ? (
        <Group title="Aguardando liberação" count={pendentes.length}>{renderList(pendentes)}</Group>
      ) : null}
      <Group title="Usuários ativos" count={ativos.length}>
        {ativos.length ? renderList(ativos) : <p className="text-sm text-secondary-label">Nenhum usuário ativo encontrado.</p>}
      </Group>
    </section>
  );
}
