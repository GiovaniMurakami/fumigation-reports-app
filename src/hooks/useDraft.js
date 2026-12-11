import { useCallback, useEffect, useRef, useState } from "react";

export const DRAFT_PREFIX = "fumigadoc.draft.";

/** Draft key scoped to a user (`u.<id>.<key>`) so drafts never leak between accounts on a shared device. */
export const userDraftKey = (userId, key) => `u.${userId || "anon"}.${key}`;

function readDraft(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && "value" in parsed ? parsed : null;
  } catch {
    return null;
  }
}

function removeDraft(storageKey) {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    /* private mode */
  }
}

/**
 * Form state persisted to localStorage (`fumigadoc.draft.<key>`), JSON only
 * (do not put File objects in it). Scope `key` with `userDraftKey`.
 *
 * A draft found on mount is exposed as `savedDraft` and NOT applied until
 * `restore()` (unless `autoRestore`). Edits via `setValue` are saved after
 * `debounceMs`. Call `clear()` after a successful submit.
 *
 * @template T
 * @param {string} key
 * @param {T} initial
 * @param {{ debounceMs?: number, autoRestore?: boolean }} [options]
 * @returns {{
 *   value: T,
 *   setValue: (next: T | ((current: T) => T)) => void,
 *   savedDraft: { value: T, savedAt: string } | null,
 *   restore: () => void,
 *   discard: () => void,
 *   clear: () => void,
 * }}
 */
export function useDraft(key, initial, { debounceMs = 400, autoRestore = false } = {}) {
  const storageKey = `${DRAFT_PREFIX}${key}`;
  const initialRef = useRef(initial);
  const [found] = useState(() => readDraft(storageKey));
  const [value, setValueState] = useState(() => (autoRestore && found ? found.value : initial));
  const [savedDraft, setSavedDraft] = useState(() => (autoRestore ? null : found));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return undefined;
    const save = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ value, savedAt: new Date().toISOString() }));
      } catch {
        /* quota / private mode */
      }
    };
    if (debounceMs <= 0) {
      save();
      return undefined;
    }
    const timer = window.setTimeout(save, debounceMs);
    return () => window.clearTimeout(timer);
  }, [dirty, value, storageKey, debounceMs]);

  const setValue = useCallback((next) => {
    setValueState((current) => (typeof next === "function" ? next(current) : next));
    setDirty(true);
  }, []);

  const restore = useCallback(() => {
    if (!savedDraft) return;
    setValueState(savedDraft.value);
    setSavedDraft(null);
    setDirty(true);
  }, [savedDraft]);

  const discard = useCallback(() => {
    removeDraft(storageKey);
    setSavedDraft(null);
  }, [storageKey]);

  const clear = useCallback(() => {
    removeDraft(storageKey);
    setSavedDraft(null);
    setDirty(false);
    setValueState(initialRef.current);
  }, [storageKey]);

  return { value, setValue, savedDraft, restore, discard, clear };
}
