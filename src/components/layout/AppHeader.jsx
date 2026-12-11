import { NavLink } from "react-router-dom";
import { cn } from "../../lib/cn";
import { FOCUS_RING } from "../../styles/uiClasses";
import { Brand } from "../Brand";
import { AccountMenu } from "./AccountMenu";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Sticky top bar.
 * @param {{ usuario?: object|null, loggingOut?: boolean, onLogout: () => void }} props
 */
export function AppHeader({ usuario, loggingOut = false, onLogout }) {
  return (
    <header
      className="sticky top-0 z-30 border-b border-separator bg-sticky backdrop-blur-xl backdrop-saturate-150"
    >
      <div className="mx-auto flex min-h-16 w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <NavLink to="/" aria-label="BioSafe Pest — início" className={cn("rounded-md", FOCUS_RING)}>
          <Brand />
        </NavLink>
        {usuario ? <AccountMenu usuario={usuario} loggingOut={loggingOut} onLogout={onLogout} /> : <ThemeToggle />}
      </div>
    </header>
  );
}
