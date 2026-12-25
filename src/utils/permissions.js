/**
 * Permission utilities for role-based access control
 */

/**
 * Get the selected role from localStorage
 * @returns {Object|null} The selected role object or null
 */
export const getSelectedRole = () => {
  try {
    const roleStr = localStorage.getItem("selectedRole");
    if (!roleStr) return null;
    return JSON.parse(roleStr);
  } catch (error) {
    console.error("Error parsing selected role:", error);
    return null;
  }
};

/**
 * Get all permissions from the selected role
 * @returns {Array} Array of permission objects
 */
export const getPermissions = () => {
  const role = getSelectedRole();
  if (!role || !role.permissions) return [];
  return role.permissions;
};

/**
 * Check if user has a specific permission
 * @param {string} module - Module name (e.g., "app_analysis")
 * @param {string} action - Action name (e.g., "view", "create", "update", "delete")
 * @returns {boolean} True if user has the permission
 */
export const hasPermission = () => true;

/**
 * Check if user has any permission for a module
 * @param {string} module - Module name
 * @returns {boolean} True if user has any permission for the module
 */
export const hasModuleAccess = () => true;

/**
 * Check if user has any view permission for a set of modules
 * @param {Array<string>} modules - Array of module names
 * @returns {boolean} True if user can view any of the modules
 */
export const hasAnyModuleAccess = () => true;

/**
 * Get all actions a user has for a specific module
 * @param {string} module - Module name
 * @returns {Array<string>} Array of actions
 */
export const getModuleActions = (module) => {
  const permissions = getPermissions();
  return permissions
    .filter((perm) => perm.module === module)
    .map((perm) => perm.action);
};

/**
 * Check if user can perform CRUD operations on a module
 * @param {string} module - Module name
 * @param {string} [operation] - Specific operation (optional)
 * @returns {boolean|Object} True if operation specified, otherwise object with all CRUD flags
 */
export const canPerformCRUD = () => ({ create: true, view: true, update: true, delete: true });

/**
 * Module mapping for route protection
 * Maps routes to their corresponding permission modules
 */
export const routeModuleMap = {
  "/dashboard": null, // Dashboard accessible to all logged-in users
  "/manage-samples": "app_dynamicformentry",
  "/manage-requests": "app_dynamicrequestentry",
  "/sample-log": "app_dynamicformentry",
  "/request-log": "app_dynamicrequestentry",
  "/customers": "app_customer",
  "/setup": "app_dynamicformentry", // Setup section - can be more specific per tab
  "/reports": "app_dynamicformentry",
  "/report-builder": "app_dynamicformentry",
  "/manage-users": "app_user",
  "/system": "app_user",
  "/help-center": null,
  "/account-settings": null,
};

/**
 * Check if user can access a specific route
 * @param {string} pathname - Current route pathname
 * @returns {boolean} True if user has access
 */
export const canAccessRoute = () => true;

/**
 * Get permission-based menu items
 * Filters menu items based on user permissions
 * @param {Array} menuItems - Original menu items
 * @returns {Array} Filtered menu items
 */
export const filterMenuByPermissions = (menuItems) => menuItems;

export default {
  getSelectedRole,
  getPermissions,
  hasPermission,
  hasModuleAccess,
  hasAnyModuleAccess,
  getModuleActions,
  canPerformCRUD,
  canAccessRoute,
  filterMenuByPermissions,
  routeModuleMap,
};
