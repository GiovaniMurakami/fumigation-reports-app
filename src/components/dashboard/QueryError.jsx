import { RotateCw } from "lucide-react";
import { Button, InlineAlert } from "../ui";

/**
 * Error alert for a failed query with a retry button.
 * @param {{ title?: string, error?: Error, onRetry: () => void, retrying?: boolean, className?: string }} props
 */
export function QueryError({ title = "Não foi possível carregar os relatórios.", error, onRetry, retrying, className }) {
  return (
    <InlineAlert
      tone="error"
      live
      title={title}
      className={className}
      action={(
        <Button variant="secondary" size="sm" onClick={onRetry} loading={retrying} iconLeft={<RotateCw className="size-4" />}>
          Tentar novamente
        </Button>
      )}
    >
      {error?.message || "Verifique sua conexão e tente de novo."}
    </InlineAlert>
  );
}
