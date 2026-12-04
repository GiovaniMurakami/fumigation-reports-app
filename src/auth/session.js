const EXPIRY_SKEW_MS = 2 * 60 * 1000;
export const SESSION_REASON_KEY = "fumigadoc.auth.reason";

export function decodeJwtPayload(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const normalized = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

export function accessExpiresAt(token) {
  const payload = decodeJwtPayload(token);
  return payload?.exp ? payload.exp * 1000 : null;
}

export function isAccessExpiringSoon(token, skewMs = EXPIRY_SKEW_MS) {
  const exp = accessExpiresAt(token);
  if (!exp) return Boolean(token);
  return Date.now() >= exp - skewMs;
}

export function markSessionExpired() {
  try {
    sessionStorage.setItem(SESSION_REASON_KEY, "expired");
  } catch {
    /* ignore */
  }
}

export function consumeSessionReason() {
  try {
    const reason = sessionStorage.getItem(SESSION_REASON_KEY);
    sessionStorage.removeItem(SESSION_REASON_KEY);
    return reason;
  } catch {
    return null;
  }
}

export function canWriteRole(role) {
  return role === "admin" || role === "funcionario";
}

export function isAdminRole(role) {
  return role === "admin";
}
