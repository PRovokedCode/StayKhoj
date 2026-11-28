import { Navigate, Outlet, useLocation } from "react-router-dom";
import AccessDeniedPage from "../pages/AccessDeniedPage.jsx";
import { useAuth } from "./AuthContext.jsx";

export default function RequireRole({ allowedRoles = [], children }) {
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return (
      <div
        className="mx-auto max-w-[760px] border-[3px] border-ink bg-cream-2 p-6 font-mono text-label uppercase text-ink shadow-sm"
        role="status"
        aria-live="polite"
      >
        Checking permissions…
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <AccessDeniedPage />;
  }

  return children ?? <Outlet />;
}
