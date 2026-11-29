import { Navigate } from "react-router-dom";
import { useAbility } from "@casl/react";
import { useAuth } from "../context/AuthContext";

export default function PrivateRoute({
  children,
  allowedRoles,
  action,
  subject,
  redirectTo = "/dashboard",
}) {
  const { auth, loading } = useAuth();
  const ability = useAbility();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!auth || !auth.accessToken) {
    return <Navigate to="/login" replace />;
  }

  // CASL permission guard (preferred)
  if (action && subject && !ability.can(action, subject)) {
    return <Navigate to={redirectTo} replace />;
  }

  // Backwards-compatible role list guard
  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return typeof children === "function" ? children(auth, ability) : children;
}
