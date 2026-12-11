import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { OfflineBanner } from "../ui";
import { AppHeader } from "./AppHeader";

/**
 * App chrome (offline banner + header) around a page. Pages wrap their
 * content in `PageShell`.
 * @param {{ children: React.ReactNode }} props
 */
export function AppLayout({ children }) {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  return (
    <div className="min-h-dvh">
      <OfflineBanner />
      <AppHeader
        usuario={auth?.usuario}
        loggingOut={loggingOut}
        onLogout={async () => {
          if (loggingOut) return;
          setLoggingOut(true);
          await logout();
          navigate("/login");
        }}
      />
      <main>{children}</main>
    </div>
  );
}
