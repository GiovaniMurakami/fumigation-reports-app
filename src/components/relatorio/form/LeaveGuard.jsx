import { useContext, useEffect } from "react";
import { UNSAFE_DataRouterContext, useBlocker } from "react-router-dom";
import { ConfirmDialog } from "../../ui";

const LEAVE_COPY = {
  title: "Sair sem salvar?",
  description: "As alterações ainda não foram salvas no relatório. O rascunho fica guardado neste navegador.",
};

/** Same copy as the in-app navigation prompt, for callers that confirm their own exits. */
export function LeaveConfirmDialog({ open, onOpenChange, onConfirm }) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={LEAVE_COPY.title}
      description={LEAVE_COPY.description}
      confirmLabel="Sair"
      cancelLabel="Continuar editando"
      tone="danger"
      onConfirm={onConfirm}
    />
  );
}

function RouterBlocker({ when, bypassRef }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    when && !bypassRef.current && currentLocation.pathname !== nextLocation.pathname);
  return (
    <LeaveConfirmDialog
      open={blocker.state === "blocked"}
      onOpenChange={(open) => { if (!open) blocker.reset?.(); }}
      onConfirm={() => blocker.proceed?.()}
    />
  );
}

/**
 * Warns before leaving with unsaved changes: `beforeunload` always, and in-app
 * navigation through `useBlocker` when the app runs on a data router
 * (`useBlocker` throws under `<BrowserRouter>`, so it is only mounted then).
 * @param {{ when: boolean, bypassRef: { current: boolean } }} props - set `bypassRef.current = true` before an intentional navigation
 */
export function LeaveGuard({ when, bypassRef }) {
  const dataRouter = useContext(UNSAFE_DataRouterContext);

  useEffect(() => {
    if (!when) return undefined;
    const handler = (event) => {
      if (bypassRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [when, bypassRef]);

  return dataRouter ? <RouterBlocker when={when} bypassRef={bypassRef} /> : null;
}
