import { useState } from "react";
import { cadastro } from "../../services/authApi";
import { Button, FormField, InlineAlert } from "../ui";
import { AuthCardHeader } from "./AuthShell";
import { PasswordField } from "./PasswordField";
import { AUTH_MESSAGES, emailError, passwordError, useTouched } from "./validation";

/**
 * "Criar conta" form. POST /auth/cadastro with `{ nome, email, senha }`.
 * @param {object} props
 * @param {string} props.email
 * @param {(email: string) => void} props.onEmailChange
 * @param {(message: string) => void} props.onSuccess - receives the confirmation message
 */
export function SignupForm({ email, onEmailChange, onSuccess }) {
  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const touched = useTouched();
  const errors = {
    nome: nome.trim() ? "" : AUTH_MESSAGES.nome,
    email: emailError(email),
    senha: passwordError(senha),
  };

  async function submit(event) {
    event.preventDefault();
    touched.submit();
    if (errors.nome || errors.email || errors.senha) return;
    setBusy(true);
    setError("");
    try {
      const data = await cadastro({ nome: nome.trim(), email: email.trim(), senha });
      onSuccess(data?.mensagem || "Cadastro recebido. Aguarde validação do admin.");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Criar conta" className="grid gap-5">
      <AuthCardHeader title="Solicitar acesso" lead="Um admin irá validar a empresa e as permissões." />
      <FormField
        label="Nome"
        autoComplete="name"
        required
        value={nome}
        onChange={setNome}
        onBlur={() => touched.touch("nome")}
        error={touched.show("nome", errors.nome)}
      />
      <FormField
        label="E-mail"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={onEmailChange}
        onBlur={() => touched.touch("email")}
        error={touched.show("email", errors.email)}
      />
      <PasswordField
        label="Senha"
        autoComplete="new-password"
        required
        hint="Mínimo de 8 caracteres."
        value={senha}
        onChange={setSenha}
        onBlur={() => touched.touch("senha")}
        error={touched.show("senha", errors.senha)}
      />
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      <Button type="submit" size="lg" block loading={busy} loadingText="Aguarde…">
        Solicitar acesso
      </Button>
    </form>
  );
}
