import { useState } from "react";

let seq = 0;
export const nextKey = (prefix = "k") => `${prefix}-${++seq}`;

/**
 * Stable React keys for a list whose items carry no id (repeatable items, lot rows).
 * Keys follow the list length: growth appends keys, shrink truncates. Use the
 * returned setter to insert/remove keys alongside the matching value change.
 * @returns {[string[], (updater: (keys: string[]) => string[]) => void]}
 */
export function useStableKeys(length, prefix) {
  const [keys, setKeys] = useState(() => Array.from({ length }, () => nextKey(prefix)));
  let current = keys;
  if (keys.length !== length) {
    current = keys.length < length
      ? [...keys, ...Array.from({ length: length - keys.length }, () => nextKey(prefix))]
      : keys.slice(0, length);
    setKeys(current);
  }
  return [current, setKeys];
}
