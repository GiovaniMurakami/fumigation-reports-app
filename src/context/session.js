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

/**
 * Expiry on the local clock: `receivedAt + (exp - iat)`, so a skewed device
 * clock does not make every request refresh. Falls back to `exp`.
 */
export function localAccessExpiresAt(token, receivedAt = Date.now()) {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return null;
  if (typeof payload.iat === "number" && payload.exp > payload.iat) return receivedAt + (payload.exp - payload.iat) * 1000;
  return payload.exp * 1000;
}

export function isAccessExpiringSoon(token, skewMs = EXPIRY_SKEW_MS, expiresAt = accessExpiresAt(token)) {
  if (!expiresAt) return Boolean(token);
  return Date.now() >= expiresAt - skewMs;
}

const DRAFT_PREFIX = "fumigadoc.draft.";
const PREFERENCES_KEY = "fumigadoc.relatorio.preferencias";

function removeStorageKeys(matches) {
  try {
    const keys = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key && matches(key)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* private mode */
  }
}

/** Removes per-user data kept in localStorage (drafts, form preferences). Call on explicit logout. */
export function clearUserStorage() {
  removeStorageKeys((key) => key.startsWith(DRAFT_PREFIX) || key.startsWith(PREFERENCES_KEY));
}

/**
 * Drops drafts/preferences saved before they were scoped by user id: their
 * owner is unknown (logout did not clear them), so they are not migrated.
 */
export function discardLegacyUserStorage() {
  removeStorageKeys((key) => key === PREFERENCES_KEY || (key.startsWith(DRAFT_PREFIX) && !key.startsWith(`${DRAFT_PREFIX}u.`)));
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
