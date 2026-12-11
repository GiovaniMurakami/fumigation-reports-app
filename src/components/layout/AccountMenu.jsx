import { Building2, LogOut, Menu, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { IconButton, Spinner } from "../ui";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEM_CLASS = cn(
  "inline-flex min-h-10 items-center gap-2 rounded-md border-0 bg-transparent px-3 text-sm font-semibold text-secondary-label transition-colors duration-150 hover:bg-fill hover:text-label",
  "max-sm:w-full max-sm:justify-start",
  FOCUS_RING,
);

/** "Todas as empresas" / "3 empresas" / company name, like the legacy header. */
function empresaResumo(usuario) {
  const empresas = [
    ...new Set(
      [...(Array.isArray(usuario?.empresas) ? usuario.empresas : []), usuario?.empresa]
        .map((empresa) => empresa?.trim())
        .filter(Boolean),
    ),
  ];
  if (empresas.length > 1) return `${empresas.length} empresas`;
  if (empresas[0]) return empresas[0];
  return usuario?.role === "admin" || usuario?.role === "funcionario" ? "Todas as empresas" : "";
}

/**
 * Signed-in navigation: greeting, theme toggle, admin links and sign out.
 * Inline on ≥sm; collapses into an animated dropdown on small screens.
 * @param {{ usuario: object, loggingOut?: boolean, onLogout: () => void }} props
 */
export function AccountMenu({ usuario, loggingOut = false, onLogout }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const isAdmin = usuario?.role === "admin";
  const resumo = empresaResumo(usuario);
  const firstName = String(usuario?.nome || "").split(" ")[0];

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const close = () => setOpen(false);
  const navClass = ({ isActive }) => cn(NAV_ITEM_CLASS, isActive && "bg-tint-soft text-tint");

  return (
    <div ref={rootRef} className="relative flex items-center gap-1">
      <IconButton
        ref={toggleRef}
        label={open ? "Fechar menu" : "Abrir menu"}
        tooltipSide="bottom"
        aria-controls="primary-navigation"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="sm:hidden"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </IconButton>
      <nav
        id="primary-navigation"
        aria-label="Navegação principal"
        data-state={open ? "open" : "closed"}
        className={cn(
          "flex items-center gap-1",
          "max-sm:absolute max-sm:right-0 max-sm:top-[calc(100%+8px)] max-sm:z-40 max-sm:w-[min(300px,calc(100vw-24px))] max-sm:origin-top-right max-sm:flex-col max-sm:items-stretch max-sm:rounded-lg max-sm:border max-sm:border-separator max-sm:bg-surface max-sm:p-2 max-sm:shadow-lg",
          "max-sm:transition-[opacity,transform,visibility] max-sm:duration-200 max-sm:ease-[var(--ease-standard)] motion-reduce:transition-none",
          open ? "max-sm:visible max-sm:translate-y-0 max-sm:scale-100 max-sm:opacity-100" : "max-sm:invisible max-sm:-translate-y-1 max-sm:scale-[0.98] max-sm:opacity-0",
        )}
      >
        <span className="mr-2 truncate text-sm text-secondary-label max-sm:mb-1 max-sm:mr-0 max-sm:border-b max-sm:border-separator max-sm:px-3 max-sm:pb-2.5 max-sm:pt-1.5">
          Olá, <b className="font-semibold text-label">{firstName}</b>
          {resumo ? ` · ${resumo}` : ""}
        </span>
        <ThemeToggle className="max-sm:hidden" />
        {isAdmin ? (
          <NavLink to="/empresas" className={navClass} onClick={close}>
            <Building2 aria-hidden="true" className="size-4" />
            Empresas
          </NavLink>
        ) : null}
        {isAdmin ? (
          <NavLink to="/usuarios" className={navClass} onClick={close}>
            <Users aria-hidden="true" className="size-4" />
            Usuários
          </NavLink>
        ) : null}
        <button
          type="button"
          className={cn(NAV_ITEM_CLASS, "disabled:opacity-55")}
          disabled={loggingOut}
          onClick={() => {
            close();
            onLogout();
          }}
        >
          {loggingOut ? <Spinner size="sm" /> : <LogOut aria-hidden="true" className="size-4" />}
          {loggingOut ? "Saindo…" : "Sair"}
        </button>
      </nav>
      <ThemeToggle className="sm:hidden" />
    </div>
  );
}
