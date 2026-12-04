import { Navigate, useLocation } from "react-router-dom";
import { canWriteRole, isAdminRole } from "../auth/session";
import { useAuth } from "../auth/AuthContext";

export function Guard({ children }) {
  const { auth } = useAuth();
  const location = useLocation();
  if (!auth) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}

export function WriteGuard({ children }) {
  const { auth } = useAuth();
  const location = useLocation();
  if (!auth) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (!canWriteRole(auth?.usuario?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export function AdminGuard({ children }) {
  const { auth } = useAuth();
  const location = useLocation();
  if (!auth) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (!isAdminRole(auth?.usuario?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
