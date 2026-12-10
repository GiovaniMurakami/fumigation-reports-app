import { useState } from "react";
import { login as loginRequest } from "../../services/authApi";
import { LINK_CLASS } from "../../styles/uiClasses";
import { Button, FormField, InlineAlert } from "../ui";
import { AuthCardHeader } from "./AuthShell";
import { PasswordField } from "./PasswordField";
import { emailError, passwordError, useTouched } from "./validation";

/**
 * "Entrar" form. Validates live (after blur/submit), then POST /auth/login.
 * @param {object} props
 * @param {string} props.email - shared with the other auth forms
 * @param {(email: string) => void} props.onEmailChange
 * @param {(session: object) => void} props.onSuccess - receives the login response
 * @param {() => void} props.onForgot - switch to "Esqueci a senha"
 * @param {React.ReactNode} [props.notice] - e.g. session expired / signup success
 */
export function LoginForm({ email, onEmailChange, onSuccess, onForgot, notice }) {
  const [senha, setSenha] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const touched = useTouched();
  const errors = { email: emailError(email), senha: passwordError(senha) };

  async function submit(event) {
    event.preventDefault();
    touched.submit();
    if (errors.email || errors.senha) return;
    setBusy(true);
    setError("");
    try {
      const data = await loginRequest({ email: email.trim(), senha });
      onSuccess(data);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Entrar" className="grid gap-5">
      <AuthCardHeader title="Bem-vindo de volta" lead="Acesse seus relatórios e lotes." />
      {notice}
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
        autoComplete="current-password"
        required
        value={senha}
        onChange={setSenha}
        onBlur={() => touched.touch("senha")}
        error={touched.show("senha", errors.senha)}
      />
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      <Button type="submit" size="lg" block loading={busy} loadingText="Aguarde…">
        Entrar na plataforma
      </Button>
      <p className="text-center text-sm">
        <button type="button" className={`${LINK_CLASS} border-0 bg-transparent`} onClick={onForgot}>
          Esqueci a senha
        </button>
      </p>
    </form>
  );
}
