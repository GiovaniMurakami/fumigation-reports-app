import { useEffect, useState } from "react";

/**
 * In-memory UI state that survives navigation inside the SPA (open a report and
 * come back) but not a page reload. Cleared on login/logout so one user never
 * sees another user's filters or selections.
 */
const memory = new Map();

export const recallView = (key) => memory.get(key);
export const rememberView = (key, value) => memory.set(key, value);
export const clearViewMemory = () => memory.clear();

/**
 * `useState` whose value is remembered under `key` and restored on the next mount.
 * @template T
 * @param {string} key
 * @param {T | (() => T)} initial
 * @returns {[T, import("react").Dispatch<import("react").SetStateAction<T>>]}
 */
export function useRememberedState(key, initial) {
  const [value, setValue] = useState(() => (
    memory.has(key) ? memory.get(key) : (typeof initial === "function" ? initial() : initial)
  ));
  useEffect(() => {
    memory.set(key, value);
  }, [key, value]);
  return [value, setValue];
}
