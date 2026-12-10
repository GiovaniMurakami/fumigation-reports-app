import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthShell } from "../components/auth/AuthShell";
import { ForgotPasswordForm } from "../components/auth/ForgotPasswordForm";
import { LoginForm } from "../components/auth/LoginForm";
import { SignupForm } from "../components/auth/SignupForm";
import { InlineAlert, Tabs, TabsContent } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { consumeSessionReason, SESSION_REASON_KEY } from "../context/session";

const TAB_ITEMS = [
  { value: "login", label: "Entrar" },
  { value: "cadastro", label: "Criar conta" },
];

function readSessionReason() {
  try {
    return sessionStorage.getItem(SESSION_REASON_KEY);
  } catch {
    return null;
  }
}

export function Login() {
  const { auth, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [success, setSuccess] = useState("");
  const [sessionReason] = useState(() => location.state?.reason || readSessionReason());
  useEffect(() => {
    consumeSessionReason();
  }, []);

  const dest = location.state?.from?.pathname || "/";
  if (auth) return <Navigate to={dest} replace />;

  const changeMode = (next) => {
    setMode(next);
    setSuccess("");
  };

  const notice = (
    <>
      {sessionReason === "expired" ? (
        <InlineAlert tone="warning">Sua sessão expirou. Entre novamente para continuar.</InlineAlert>
      ) : null}
      {success ? <InlineAlert tone="success" live>{success}</InlineAlert> : null}
    </>
  );

  return (
    <AuthShell
      eyebrow="EVIDÊNCIA. CONTROLE. CONFIANÇA."
      title="Tratamentos documentados do campo ao cliente."
      lead="Centralize relatórios de fumigação, fotos e informações por lote em um único lugar seguro."
      features={["Evidências fotográficas", "Busca rápida por lote", "Compartilhamento seguro"]}
    >
      <Tabs
        aria-label="Tipo de acesso"
        items={TAB_ITEMS}
        value={mode === "cadastro" ? "cadastro" : "login"}
        onValueChange={changeMode}
        listClassName="mb-2 w-full [&>*]:flex-1 [&>*]:justify-center"
      >
        <TabsContent value="login">
          {mode === "esqueci" ? (
            <div key="esqueci" className="animate-fade-in motion-reduce:animate-none">
              <ForgotPasswordForm email={email} onEmailChange={setEmail} onBack={() => changeMode("login")} />
            </div>
          ) : (
            <div key="login" className="animate-fade-in motion-reduce:animate-none">
              <LoginForm
                email={email}
                onEmailChange={setEmail}
                notice={notice}
                onForgot={() => changeMode("esqueci")}
                onSuccess={(data) => {
                  login(data);
                  navigate(dest, { replace: true });
                }}
              />
            </div>
          )}
        </TabsContent>
        <TabsContent value="cadastro">
          <SignupForm
            email={email}
            onEmailChange={setEmail}
            onSuccess={(message) => {
              setMode("login");
              setSuccess(message);
            }}
          />
        </TabsContent>
      </Tabs>
    </AuthShell>
  );
}
