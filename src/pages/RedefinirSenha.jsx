import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AuthCardHeader, AuthShell } from "../components/auth/AuthShell";
import { ResetPasswordForm } from "../components/auth/ResetPasswordForm";
import { InlineAlert } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { LINK_CLASS } from "../styles/uiClasses";

export function RedefinirSenha() {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => String(params.get("token") || "").trim());
  const redirectTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(redirectTimer.current), []);
  // Keeps the reset token out of the address bar, history and Referer.
  useEffect(() => {
    if (params.has("token")) setParams({}, { replace: true });
  }, [params, setParams]);

  if (auth) return <Navigate to="/" replace />;

  return (
    <AuthShell
      eyebrow="ACESSO SEGURO"
      title="Escolha uma nova senha."
      lead="O link de redefinição é válido por 1 hora e só pode ser usado uma vez."
    >
      <div className="grid gap-5">
        <AuthCardHeader title="Redefinir senha" lead="Digite a nova senha para recuperar o acesso." />
        {!token ? (
          <InlineAlert tone="error">Link inválido ou incompleto. Solicite um novo em Entrar.</InlineAlert>
        ) : (
          <ResetPasswordForm
            token={token}
            onSuccess={() => {
              redirectTimer.current = window.setTimeout(() => navigate("/login", { replace: true }), 1200);
            }}
          />
        )}
        <p className="text-center text-sm">
          <Link className={LINK_CLASS} to="/login">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Voltar ao login
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
