import { useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { consumeSessionReason } from "../auth/session";
import { useAuth } from "../auth/AuthContext";
import { AppleIcon } from "../components/AppleIcon";
import { Brand } from "../components/Brand";
import { Field } from "../components/Field";
import { useTheme } from "../theme/ThemeContext";

export function Login() {
  const { auth, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ nome: "", email: "", senha: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const sessionHint = useMemo(() => {
    const reason = location.state?.reason || consumeSessionReason();
    return reason === "expired" ? "Sua sessão expirou. Entre novamente para continuar." : "";
  }, [location.state]);

  if (auth) {
    const dest = location.state?.from?.pathname || "/";
    return <Navigate to={dest} replace />;
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (mode === "cadastro") {
        const data = await api.cadastro(form);
        setMode("login");
        setSuccess(
          data.mensagem || "Cadastro recebido. Aguarde validação do admin.",
        );
      } else if (mode === "esqueci") {
        const data = await api.esqueciSenha({ email: form.email });
        setSuccess(data.mensagem || "Se o e-mail existir, enviaremos o link.");
      } else {
        const data = await api.login(form);
        login(data);
        const dest = location.state?.from?.pathname || "/";
        navigate(dest, { replace: true });
      }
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
        <p className="eyebrow">EVIDÊNCIA. CONTROLE. CONFIANÇA.</p>
        <h1>Tratamentos documentados do campo ao cliente.</h1>
        <p className="auth-lead">
          Centralize relatórios de fumigação, fotos e informações por lote em um
          único lugar seguro.
        </p>
        <div className="feature-row">
          <span>✓ Evidências fotográficas</span>
          <span>✓ Busca rápida por lote</span>
          <span>✓ Compartilhamento seguro</span>
        </div>
      </section>
      <section className="auth-card">
        <div className="tabs" role="tablist" aria-label="Tipo de acesso">
          <button
            className={mode === "login" || mode === "esqueci" ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={mode === "login" || mode === "esqueci"}
            onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
          >
            Entrar
          </button>
          <button
            className={mode === "cadastro" ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={mode === "cadastro"}
            onClick={() => { setMode("cadastro"); setError(""); setSuccess(""); }}
          >
            Criar conta
          </button>
        </div>
        <h2>
          {mode === "login"
            ? "Bem-vindo de volta"
            : mode === "esqueci"
              ? "Esqueci a senha"
              : "Solicitar acesso"}
        </h2>
        <p className="auth-card-lead">
          {mode === "login"
            ? "Acesse seus relatórios e lotes."
            : mode === "esqueci"
              ? "Informe o e-mail da conta para receber o link de redefinição."
              : "Um admin irá validar a empresa e as permissões."}
        </p>
        {sessionHint ? <p className="aviso-sessao">{sessionHint}</p> : null}
        <form onSubmit={submit}>
          {mode === "cadastro" && (
            <Field
              label="Nome"
              value={form.nome}
              onChange={(nome) => setForm({ ...form, nome })}
              required
              autoComplete="name"
            />
          )}
          <Field
            label="E-mail"
            type="email"
            value={form.email}
            onChange={(email) => setForm({ ...form, email })}
            required
            autoComplete="email"
          />
          {mode !== "esqueci" && (
            <Field
              label="Senha"
              type="password"
              minLength="8"
              value={form.senha}
              onChange={(senha) => setForm({ ...form, senha })}
              required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          )}
          {error && <div className="error">{error}</div>}
          {success && <div className="success">{success}</div>}
          <button className="primary full" disabled={busy}>
            {busy
              ? "Aguarde…"
              : mode === "login"
                ? "Entrar na plataforma"
                : mode === "esqueci"
                  ? "Enviar link"
                  : "Solicitar acesso"}
          </button>
        </form>
        {mode === "login" && (
          <p className="auth-card-lead" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="link"
              onClick={() => { setMode("esqueci"); setError(""); setSuccess(""); }}
            >
              Esqueci a senha
            </button>
          </p>
        )}
        {mode === "esqueci" && (
          <p className="auth-card-lead" style={{ marginTop: 14 }}>
            <button
              type="button"
              className="link"
              onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
            >
              ← Voltar ao login
            </button>
          </p>
        )}
      </section>
    </div>
  );
}
