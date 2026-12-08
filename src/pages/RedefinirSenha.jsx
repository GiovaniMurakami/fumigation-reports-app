import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { AppleIcon } from "../components/AppleIcon";
import { Brand } from "../components/Brand";
import { Field } from "../components/Field";
import { useTheme } from "../theme/ThemeContext";

export function RedefinirSenha() {
  const { auth } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = useMemo(() => String(params.get("token") || "").trim(), [params]);
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  if (auth) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    if (!token) {
      setError("Link inválido. Solicite uma nova redefinição.");
      return;
    }
    if (senha.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (senha !== confirmacao) {
      setError("As senhas não coincidem.");
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await api.redefinirSenha({ token, senha });
      setSuccess(data.mensagem || "Senha atualizada.");
      setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <button
        className="link theme-toggle auth-theme-toggle"
        type="button"
        aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
        title={theme === "dark" ? "Modo claro" : "Modo escuro"}
        onClick={() => toggleTheme()}
      >
        <AppleIcon name={theme === "dark" ? "sun" : "moon"} size={18} />
      </button>
      <section className="auth-copy">
        <Brand />
        <p className="eyebrow">ACESSO SEGURO</p>
        <h1>Escolha uma nova senha.</h1>
        <p className="auth-lead">
          O link de redefinição é válido por 1 hora e só pode ser usado uma vez.
        </p>
      </section>
      <section className="auth-card">
        <h2>Redefinir senha</h2>
        <p className="auth-card-lead">Digite a nova senha para recuperar o acesso.</p>
        {!token ? (
          <div className="error">Link inválido ou incompleto. Solicite um novo em Entrar.</div>
        ) : (
          <form onSubmit={submit}>
            <Field
              label="Nova senha"
              type="password"
              minLength="8"
              value={senha}
              onChange={setSenha}
              required
              autoComplete="new-password"
            />
            <Field
              label="Confirmar senha"
              type="password"
              minLength="8"
              value={confirmacao}
              onChange={setConfirmacao}
              required
              autoComplete="new-password"
            />
            {error && <div className="error">{error}</div>}
            {success && <div className="success">{success}</div>}
            <button className="primary full" disabled={busy}>
              {busy ? "Salvando…" : "Salvar nova senha"}
            </button>
          </form>
        )}
        <p className="auth-card-lead" style={{ marginTop: 16 }}>
          <Link className="link" to="/login">← Voltar ao login</Link>
        </p>
      </section>
    </div>
  );
}
