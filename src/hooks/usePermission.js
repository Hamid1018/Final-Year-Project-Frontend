import { useMemo } from "react";
import {
  getSelectedRole,
  getPermissions,
  hasPermission,
  hasModuleAccess,
  getModuleActions,
  canPerformCRUD,
} from "../utils/permissions";

/**
 * Custom hook for checking permissions in components
 * 
 * @returns {Object} Permission checking utilities
 * 
 * @example
 * function MyComponent() {
 *   const { canView, canCreate, canEdit, canDelete, hasAccess } = usePermission('app_analysis');
 *   
 *   return (
 *     <div>
 *       {canView && <AnalysisList />}
 *       {canCreate && <CreateButton />}
 *     </div>
 *   );
 * }
 */
export default function usePermission(module) {
  const permissions = useMemo(() => getPermissions(), []);
  const role = useMemo(() => getSelectedRole(), []);

  const hasAccess = useMemo(() => {
    if (!module) return true;
    return hasModuleAccess(module);
  }, [module]);

  const canView = useMemo(() => {
    if (!module) return false;
    return hasPermission(module, "view");
  }, [module]);

  const canCreate = useMemo(() => {
    if (!module) return false;
    return hasPermission(module, "create");
  }, [module]);

  const canEdit = useMemo(() => {
    if (!module) return false;
    return hasPermission(module, "update");
  }, [module]);

  const canDelete = useMemo(() => {
    if (!module) return false;
    return hasPermission(module, "delete");
  }, [module]);

  const actions = useMemo(() => {
    if (!module) return [];
    return getModuleActions(module);
  }, [module]);

  const check = (action) => {
    if (!module || !action) return false;
    return hasPermission(module, action);
  };

  const checkAny = (modules) => {
    return modules.some((m) => hasModuleAccess(m));
  };

  return {
    // Role info
    role,
    permissions,
    
    // Module-specific checks
    hasAccess,
    canView,
    canCreate,
    canEdit,
    canDelete,
    actions,
    
    // Generic check functions
    check,
    checkAny,
    
    // Direct imports (for advanced usage)
    hasPermission: (m, a) => hasPermission(m, a),
    hasModuleAccess: (m) => hasModuleAccess(m),
    canPerformCRUD: (m) => canPerformCRUD(m),
  };
}
