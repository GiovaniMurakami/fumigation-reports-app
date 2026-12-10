import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { canWriteRole, isAdminRole } from "../context/session";

/**
 * Renders `children` when signed in (and `allow(role)` passes); otherwise
 * redirects to /login (keeping `from`) or to the home page.
 */
function RoleGuard({ allow, children }) {
  const { auth } = useAuth();
  const location = useLocation();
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
