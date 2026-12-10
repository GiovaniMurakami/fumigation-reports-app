import { useCallback, useState } from "react";

/**
 * State that belongs to a `scope` (e.g. the applied filters of a query). While
 * the scope is unchanged the value survives refetches; when the scope changes
 * (or before the first update) `fallback` is used, so defaults can follow the data.
 * @template T
 * @param {string} scope
 * @param {T} fallback
 * @returns {[T, (updater: T | ((current: T) => T)) => void]}
 */
export function useScopedState(scope, fallback) {
  const [state, setState] = useState({ scope: null, value: undefined });
  const value = state.scope === scope ? state.value : fallback;
  const update = useCallback((updater) => {
    setState((current) => {
      const base = current.scope === scope ? current.value : fallback;
      return { scope, value: typeof updater === "function" ? updater(base) : updater };
    });
  }, [scope, fallback]);
  return [value, update];
}

/** Returns a new Set with `key` toggled. */
export const toggleInSet = (set, key) => {
  const next = new Set(set);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
};
