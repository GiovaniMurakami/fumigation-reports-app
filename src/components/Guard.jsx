import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { canWriteRole, isAdminRole } from "../context/session";
import { Spinner } from "./ui";

/**
 * Renders `children` when signed in (and `allow(role)` passes); otherwise
 * redirects to /login (keeping `from`) or to the home page. Shows a spinner
 * while the session is restored on page load.
 */
function RoleGuard({ allow, children }) {
  const { auth, restoring } = useAuth();
  const location = useLocation();
  if (auth && restoring) {
    return (
      <div className="grid min-h-dvh place-items-center text-secondary-label">
        <Spinner size="lg" label="Restaurando sessão…" />
      </div>
    );
  }
  if (!auth) return <Navigate to="/login" replace state={{ from: location }} />;
  if (allow && !allow(auth.usuario?.role)) return <Navigate to="/" replace />;
  return children;
}

/** Any signed-in user. */
export function Guard({ children }) {
  return <RoleGuard>{children}</RoleGuard>;
}

/** Admin or funcionário (can create reports). */
export function WriteGuard({ children }) {
  return <RoleGuard allow={canWriteRole}>{children}</RoleGuard>;
}

/** Admin only. */
export function AdminGuard({ children }) {
  return <RoleGuard allow={isAdminRole}>{children}</RoleGuard>;
}
