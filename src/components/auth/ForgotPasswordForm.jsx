import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { esqueciSenha } from "../../services/authApi";
import { LINK_CLASS } from "../../styles/uiClasses";
import { Button, FormField, InlineAlert } from "../ui";
import { AuthCardHeader } from "./AuthShell";
import { emailError, useTouched } from "./validation";

/**
 * "Esqueci a senha" form. POST /auth/esqueci-senha with `{ email }`.
 * @param {object} props
 * @param {string} props.email
 * @param {(email: string) => void} props.onEmailChange
 * @param {() => void} props.onBack - back to "Entrar"
 */
export function ForgotPasswordForm({ email, onEmailChange, onBack }) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const touched = useTouched();
  const fieldError = emailError(email);

  async function submit(event) {
    event.preventDefault();
    touched.submit();
    if (fieldError) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await esqueciSenha({ email: email.trim() });
      setSuccess(data?.mensagem || "Se o e-mail existir, enviaremos o link.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Esqueci a senha" className="grid gap-5">
      <AuthCardHeader title="Esqueci a senha" lead="Informe o e-mail da conta para receber o link de redefinição." />
      <FormField
        label="E-mail"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        value={email}
        onChange={(value) => {
          onEmailChange(value);
          if (success) setSuccess("");
        }}
        onBlur={() => touched.touch("email")}
        error={touched.show("email", fieldError)}
      />
      {error ? <InlineAlert tone="error" live>{error}</InlineAlert> : null}
      {success ? <InlineAlert tone="success" live>{success}</InlineAlert> : null}
      <Button type="submit" size="lg" block loading={busy} loadingText="Aguarde…">
        Enviar link
      </Button>
      <p className="text-center text-sm">
        <button type="button" className={`${LINK_CLASS} border-0 bg-transparent`} onClick={onBack}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar ao login
        </button>
      </p>
    </form>
  );
}
