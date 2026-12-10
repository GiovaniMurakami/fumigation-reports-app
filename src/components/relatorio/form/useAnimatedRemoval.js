import { useCallback, useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../../lib/focus";

const EXIT_MS = 160;

/**
 * Plays the exit animation (`animate-fade-out`) before removing a keyed row.
 * `removeAt(index, key)` runs after the animation (immediately with reduced motion)
 * with the row's index at that moment.
 * @returns {{ leaving: Set<string>, remove: (key: string) => void }}
 */
export function useAnimatedRemoval(keys, removeAt) {
  const [leaving, setLeaving] = useState(() => new Set());
  const latest = useRef({ keys, removeAt });
  const timers = useRef(new Set());

  useEffect(() => {
    latest.current = { keys, removeAt };
  });

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const remove = useCallback((key) => {
    const finish = () => {
      setLeaving((current) => {
        if (!current.has(key)) return current;
        const next = new Set(current);
        next.delete(key);
        return next;
      });
      const index = latest.current.keys.indexOf(key);
      if (index >= 0) latest.current.removeAt(index, key);
    };
    if (prefersReducedMotion()) {
      finish();
      return;
    }
    setLeaving((current) => new Set(current).add(key));
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      finish();
    }, EXIT_MS);
    timers.current.add(timer);
  }, []);

  return { leaving, remove };
}
