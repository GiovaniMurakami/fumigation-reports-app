import { useCallback, useEffect, useState } from "react";
import { recallView, rememberView } from "../../lib/viewMemory";

/**
 * State that belongs to a `scope` (e.g. the applied filters of a query). While
 * the scope is unchanged the value survives refetches; when the scope changes
 * (or before the first update) `fallback` is used, so defaults can follow the data.
 * With `memoryKey` the state also survives leaving and re-entering the page.
 * @template T
 * @param {string} scope
 * @param {T} fallback
 * @param {string} [memoryKey]
 * @returns {[T, (updater: T | ((current: T) => T)) => void]}
 */
export function useScopedState(scope, fallback, memoryKey) {
  const [state, setState] = useState(() => (memoryKey && recallView(memoryKey)) || { scope: null, value: undefined });
  useEffect(() => {
    if (memoryKey) rememberView(memoryKey, state);
  }, [memoryKey, state]);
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
