import { useState } from "react";
import { redefinirSenha } from "../../services/authApi";
import { Button, InlineAlert } from "../ui";
import { PasswordField } from "./PasswordField";
import { confirmError, passwordError, useTouched } from "./validation";

/**
 * New password + confirmation. POST /auth/redefinir-senha with `{ token, senha }`.
 * @param {object} props
 * @param {string} props.token - reset token from the e-mail link
 * @param {(message: string) => void} props.onSuccess - called with the API message
 */
export function ResetPasswordForm({ token, onSuccess }) {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const touched = useTouched();
  const errors = { senha: passwordError(senha), confirmacao: confirmError(senha, confirmacao) };

  async function submit(event) {
    event.preventDefault();
    touched.submit();
    if (!token) {
      setError("Link inválido. Solicite uma nova redefinição.");
      return;
    }
    if (errors.senha || errors.confirmacao) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await redefinirSenha({ token, senha });
      const message = data?.mensagem || "Senha atualizada.";
      setSuccess(message);
      onSuccess?.(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Redefinir senha" className="grid gap-5">
      <PasswordField
        label="Nova senha"
        autoComplete="new-password"
        required
        hint="Mínimo de 8 caracteres."
        value={senha}
        onChange={setSenha}
        onBlur={() => touched.touch("senha")}
        error={touched.show("senha", errors.senha)}
      />
      <PasswordField
        label="Confirmar senha"
        autoComplete="new-password"
        required
        value={confirmacao}
        onChange={setConfirmacao}
        onBlur={() => touched.touch("confirmacao")}
        error={touched.show("confirmacao", errors.confirmacao) || (confirmacao && confirmacao.length >= senha.length ? errors.confirmacao : "")}
        hint={confirmacao && !errors.confirmacao ? "As senhas coincidem." : undefined}
      />
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      {success ? <InlineAlert tone="success" live>{success}</InlineAlert> : null}
      <Button type="submit" size="lg" block loading={busy} loadingText="Salvando…" disabled={Boolean(success)}>
        Salvar nova senha
      </Button>
    </form>
  );
}
