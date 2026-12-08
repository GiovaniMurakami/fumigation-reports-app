import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { AdminGuard, Guard, WriteGuard } from "./components/Guard";
import { ToastProvider } from "./components/Toast";
import { Dashboard } from "./pages/Dashboard";
import { Detail } from "./pages/Detail";
import { EmpresasAdmin } from "./pages/EmpresasAdmin";
import { Login } from "./pages/Login";
import { NewReport } from "./pages/NewReport";
import { PacotePublico } from "./pages/PacotePublico";
import { RedefinirSenha } from "./pages/RedefinirSenha";
import { UsersAdmin } from "./pages/UsersAdmin";
import { ThemeProvider } from "./theme/ThemeContext";

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/redefinir-senha" element={<RedefinirSenha />} />
              <Route path="/compartilhado/:token" element={<Detail shared />} />
              <Route path="/pacote/:token" element={<PacotePublico />} />
              <Route
                path="/"
                element={(
                  <Guard>
                    <Dashboard />
                  </Guard>
                )}
              />
              <Route
                path="/novo"
                element={(
                  <WriteGuard>
                    <NewReport />
                  </WriteGuard>
                )}
              />
              <Route
                path="/empresas"
                element={(
                  <AdminGuard>
                    <EmpresasAdmin />
                  </AdminGuard>
                )}
              />
              <Route
                path="/usuarios"
                element={(
                  <AdminGuard>
                    <UsersAdmin />
                  </AdminGuard>
                )}
              />
              <Route
                path="/relatorios/:id"
                element={(
                  <Guard>
                    <Detail />
                  </Guard>
                )}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
