import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { prefersReducedMotion } from "../../lib/focus";
import { Tooltip } from "./Tooltip";

const ToastContext = createContext(null);
let idSeq = 0;
const EXIT_MS = 180;

const VARIANT_CLASS = {
  ok: "bg-toast-ok",
  erro: "bg-toast-erro",
  info: "bg-toast",
};

/**
 * Toast host. API identical to the legacy `components/Toast.jsx`:
 * `const { toast } = useToast(); toast(message, variant = "info", ttl = 4200)`
 * with variant "ok" | "erro" | "info". Keeps at most 5 toasts.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Set());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const later = useCallback((fn, ms) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      fn();
    }, ms);
    timers.current.add(timer);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((atual) => atual.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    later(() => setToasts((atual) => atual.filter((t) => t.id !== id)), prefersReducedMotion() ? 0 : EXIT_MS);
  }, [later]);

  const toast = useCallback((message, variant = "info", ttl = 4200) => {
    if (!message) return;
    const id = ++idSeq;
    setToasts((atual) => [...atual.slice(-4), { id, message, variant, leaving: false }]);
    later(() => dismiss(id), ttl);
  }, [dismiss, later]);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[80] grid w-[min(360px,calc(100vw-24px))] gap-2 max-sm:bottom-3 max-sm:right-3"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start justify-between gap-2.5 rounded-lg px-3.5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.22)]",
              item.leaving ? "animate-toast-out" : "animate-toast-in",
              "motion-reduce:animate-none",
              VARIANT_CLASS[item.variant] ?? VARIANT_CLASS.info,
            )}
          >
            <span>{item.message}</span>
            <Tooltip content="Fechar aviso" side="left">
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Fechar"
                className="-mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded-sm border-0 bg-transparent p-0 text-inherit opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-white"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </Tooltip>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** @returns {{ toast: (message: string, variant?: "ok"|"erro"|"info", ttl?: number) => void }} */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) return { toast: (message) => { if (message) console.info(message); } };
  return ctx;
}

/** Banner shown while the browser is offline. */
export function OfflineBanner() {
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (online) return null;
  return (
    <div role="status" className="animate-slide-up bg-toast px-4 py-2.5 text-center text-sm font-semibold text-[#f5f5f7] motion-reduce:animate-none">
      Sem conexão. Algumas ações podem falhar até a rede voltar.
    </div>
  );
}
