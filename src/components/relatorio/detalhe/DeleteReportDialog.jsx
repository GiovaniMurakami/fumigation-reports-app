import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useExcluirRelatorio } from "../../../hooks";
import { ConfirmDialog, InlineAlert, useToast } from "../../ui";

/**
 * Soft-delete confirmation. On success: toast + back to the dashboard.
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, item: object }} props
 */
export function DeleteReportDialog({ open, onOpenChange, item }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const excluir = useExcluirRelatorio();
  const [error, setError] = useState("");

  const confirm = async () => {
    setError("");
    try {
      await excluir.mutateAsync(item.id);
      toast("Relatório em exclusão. Remoção definitiva em 7 dias.", "ok");
      onOpenChange(false);
      navigate("/");
    } catch (err) {
      setError(err.message);
      toast(err.message, "erro");
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError("");
        onOpenChange(next);
      }}
      title="Excluir relatório?"
      description={`O relatório ${item.numeroOs || item.id} sai da listagem agora e fica 7 dias em standby antes da exclusão definitiva. Links de compartilhamento são desativados.`}
      confirmLabel="Sim, excluir"
      tone="danger"
      loading={excluir.isPending}
      onConfirm={confirm}
    >
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
    </ConfirmDialog>
  );
}
