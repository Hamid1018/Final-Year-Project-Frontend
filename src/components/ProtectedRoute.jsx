import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { canAccessRoute } from "../utils/permissions";

/**
 * ProtectedRoute - Wrapper component for routes that require authentication
 * and optionally permission checks
 * 
 * @param {React.ReactNode} children - Child components to render
 * @param {string} [module] - Optional module name for permission check
 * @param {string} [action] - Optional action name for permission check (defaults to "view")
 */
export default function ProtectedRoute({ children, module, action = "view" }) {
  const { isLoggedIn } = useSelector((state) => state.auth);
  const location = useLocation();

  // Redirect to login if not authenticated
  if (!isLoggedIn) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // If module is specified, check permission
  if (module) {
    const hasAccess = canAccessRoute(location.pathname);
    if (!hasAccess) {
      // Redirect to dashboard if no access
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
}
