import { useCallback, useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "../../../lib/focus";

/**
 * FLIP position animation for reordered children marked with `data-flip-key`.
 * Call the returned `capture()` right before changing the order; the next
 * render animates each moved child from its old position. No-op with reduced motion.
 * @param {{ current: HTMLElement | null }} containerRef
 * @returns {() => void} capture
 */
export function useFlip(containerRef) {
  const snapshot = useRef(null);

  const capture = useCallback(() => {
    const container = containerRef.current;
    if (!container || prefersReducedMotion()) return;
    snapshot.current = new Map(
      Array.from(container.querySelectorAll("[data-flip-key]"), (node) => [node.dataset.flipKey, node.getBoundingClientRect()]),
    );
  }, [containerRef]);

  useLayoutEffect(() => {
    const before = snapshot.current;
    if (!before) return;
    snapshot.current = null;
    containerRef.current?.querySelectorAll("[data-flip-key]").forEach((node) => {
      const previous = before.get(node.dataset.flipKey);
      if (!previous || typeof node.animate !== "function") return;
      const current = node.getBoundingClientRect();
      const dx = previous.left - current.left;
      const dy = previous.top - current.top;
      if (!dx && !dy) return;
      node.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: 240, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      );
    });
  });

  return capture;
}
