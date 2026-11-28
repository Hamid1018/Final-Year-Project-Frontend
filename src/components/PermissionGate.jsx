import React from "react";
import PropTypes from "prop-types";
import { hasPermission, hasModuleAccess, canPerformCRUD } from "../utils/permissions";

/**
 * PermissionGate - Component to conditionally render content based on permissions
 * 
 * @param {Object} props
 * @param {string} props.module - Module name to check permissions for
 * @param {string} [props.action] - Specific action to check (view, create, update, delete)
 * @param {boolean} [props.requireAll] - If true, requires all CRUD permissions
 * @param {React.ReactNode} props.children - Children to render if permission check passes
 * @param {React.ReactNode} [props.fallback] - Fallback content if permission check fails
 * 
 * @example
 * // Show only if user has view permission
 * <PermissionGate module="app_analysis" action="view">
 *   <AnalysisList />
 * </PermissionGate>
 * 
 * @example
 * // Show only if user has create permission
 * <PermissionGate module="app_analysis" action="create">
 *   <CreateButton />
 * </PermissionGate>
 * 
 * @example
 * // Show only if user has any access to module
 * <PermissionGate module="app_analysis">
 *   <AnalysisSection />
 * </PermissionGate>
 */
export default function PermissionGate({
  module,
  action,
  requireAll = false,
  children,
  fallback = null,
}) {
  const hasAccess = React.useMemo(() => {
    if (!module) return true;

    if (requireAll) {
      const crud = canPerformCRUD(module);
      return crud.create && crud.view && crud.update && crud.delete;
    }

    if (action) {
      return hasPermission(module, action);
    }

    return hasModuleAccess(module);
  }, [module, action, requireAll]);

  if (!hasAccess) {
    return fallback;
  }

  return children;
}

PermissionGate.propTypes = {
  module: PropTypes.string.isRequired,
  action: PropTypes.oneOf(["view", "create", "update", "delete", "cancel_restore", "reactivate", "receive", "release", "result_entry"]),
  requireAll: PropTypes.bool,
  children: PropTypes.node.isRequired,
  fallback: PropTypes.node,
};

/**
 * PermissionButton - Button component that disables/hides based on permissions
 * 
 * @param {Object} props
 * @param {string} props.module - Module name
 * @param {string} [props.action] - Action required
 * @param {boolean} [props.hideIfNoPermission] - If true, hides button instead of disabling
 * @param {React.ReactNode} props.children - Button content
 * @param {Object} [props.buttonProps] - Additional button props
 */
export function PermissionButton({
  module,
  action = "view",
  hideIfNoPermission = false,
  children,
  buttonProps = {},
}) {
  const hasAccess = React.useMemo(() => {
    if (!module) return true;
    return hasPermission(module, action);
  }, [module, action]);

  if (!hasAccess) {
    if (hideIfNoPermission) {
      return null;
    }
    return (
      <button disabled className="btn btn_disabled" {...buttonProps}>
        {children}
      </button>
    );
  }

  return (
    <button className="btn btn_primary" {...buttonProps}>
      {children}
    </button>
  );
}

PermissionButton.propTypes = {
  module: PropTypes.string.isRequired,
  action: PropTypes.oneOf(["view", "create", "update", "delete"]),
  hideIfNoPermission: PropTypes.bool,
  children: PropTypes.node.isRequired,
  buttonProps: PropTypes.object,
};
