import { useEffect, useRef } from "react";

/** Calls `refetch` whenever the tab becomes visible again. */
export function useRefetchOnFocus(refetch, enabled = true) {
  const refetchRef = useRef(refetch);

  useEffect(() => {
    refetchRef.current = refetch;
  }, [refetch]);

  useEffect(() => {
    if (!enabled) return undefined;
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refetchRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [enabled]);
}
