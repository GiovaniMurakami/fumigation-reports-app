import { Navigate } from "react-router-dom";
import { AdminGuard, Guard, WriteGuard } from "./components/Guard";
import { Dashboard } from "./pages/Dashboard";
import { Detail } from "./pages/Detail";
import { EditReport } from "./pages/EditReport";
import { EmpresasAdmin } from "./pages/EmpresasAdmin";
import { Login } from "./pages/Login";
import { NewReport } from "./pages/NewReport";
import { PacotePublico } from "./pages/PacotePublico";
import { RedefinirSenha } from "./pages/RedefinirSenha";
import { UsersAdmin } from "./pages/UsersAdmin";

/** Route objects for `createBrowserRouter` (data router, so `useBlocker` works). */
export const appRoutes = [
  { path: "/login", element: <Login /> },
  { path: "/redefinir-senha", element: <RedefinirSenha /> },
  { path: "/compartilhado/:token", element: <Detail shared /> },
  { path: "/pacote/:token", element: <PacotePublico /> },
  { path: "/", element: <Guard><Dashboard /></Guard> },
  { path: "/novo", element: <WriteGuard><NewReport /></WriteGuard> },
  { path: "/empresas", element: <AdminGuard><EmpresasAdmin /></AdminGuard> },
  { path: "/usuarios", element: <AdminGuard><UsersAdmin /></AdminGuard> },
  { path: "/relatorios/:id", element: <Guard><Detail /></Guard> },
  { path: "/relatorios/:id/editar", element: <AdminGuard><EditReport /></AdminGuard> },
  { path: "*", element: <Navigate to="/" replace /> },
];
