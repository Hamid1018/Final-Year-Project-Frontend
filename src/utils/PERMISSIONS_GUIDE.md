# Permission-Based Access Control System

This document explains how to use the permission system implemented in the application.

## Overview

The permission system controls access to different parts of the application based on user roles and permissions retrieved from the login API. Permissions are stored in localStorage after the user selects a role during login.

## Architecture

### Files Created

1. **`src/utils/permissions.js`** - Core permission utility functions
2. **`src/hooks/usePermission.js`** - React hook for checking permissions in components
3. **`src/components/PermissionGate.jsx`** - Components for conditional rendering
4. **`src/components/ProtectedRoute.jsx`** - Route protection wrapper
5. **`src/layout/Sidebar.jsx`** - Updated to filter menu items based on permissions
6. **`src/pages/developer/Setup.jsx`** - Updated to filter tabs based on permissions

## Permission Structure

Permissions are stored in localStorage as `selectedRole`:

```json
{
  "id": 17,
  "name": "waleed test",
  "permissions": [
    {
      "id": 1686,
      "module": "app_analysis",
      "action": "create"
    },
    {
      "id": 1687,
      "module": "app_analysis",
      "action": "view"
    }
  ]
}
```

## Module Naming Convention

Modules follow the pattern: `app_<entity_name>`

Examples:
- `app_analysis` - Analysis module
- `app_customer` - Customer module
- `app_user` - User module
- `app_dynamicformentry` - Dynamic Form Entry (Samples)
- `app_dynamicrequestentry` - Dynamic Request Entry (Requests)

## Action Types

- `view` - View/list records
- `create` - Create new records
- `update` - Edit existing records
- `delete` - Delete records
- `cancel_restore` - Cancel/restore operations
- `reactivate` - Reactivate records
- `receive` - Receive operations
- `release` - Release operations
- `result_entry` - Enter results

## Usage Guide

### 1. Using the `usePermission` Hook (Recommended for Pages)

```jsx
import usePermission from "../../hooks/usePermission";

function MyPage() {
  const { canView, canCreate, canEdit, canDelete, hasAccess, check } = usePermission("app_customer");
  
  // Redirect if no view access
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return (
    <div>
      {/* Show button only if user has create permission */}
      {canCreate && (
        <button onClick={handleCreate}>Add New</button>
      )}
      
      {/* Show edit button only if user has update permission */}
      {canEdit && (
        <button onClick={handleEdit}>Edit</button>
      )}
      
      {/* Show delete button only if user has delete permission */}
      {canDelete && (
        <button onClick={handleDelete}>Delete</button>
      )}
    </div>
  );
}
```

### 2. Using `PermissionGate` Component (Recommended for JSX)

```jsx
import PermissionGate from "../../components/PermissionGate";

function MyComponent() {
  return (
    <div>
      {/* Show content only if user has view permission */}
      <PermissionGate module="app_analysis" action="view">
        <AnalysisList />
      </PermissionGate>
      
      {/* Show button only if user has create permission */}
      <PermissionGate module="app_analysis" action="create">
        <button>Create Analysis</button>
      </PermissionGate>
      
      {/* Show fallback if no permission */}
      <PermissionGate 
        module="app_analysis" 
        action="delete"
        fallback={<p>You don't have permission to delete</p>}
      >
        <DeleteButton />
      </PermissionGate>
    </div>
  );
}
```

### 3. Using Permission Utility Functions Directly

```jsx
import { hasPermission, hasModuleAccess, canPerformCRUD } from "../../utils/permissions";

function MyComponent() {
  // Check specific permission
  const canCreate = hasPermission("app_customer", "create");
  
  // Check if user has any access to module
  const hasAccess = hasModuleAccess("app_customer");
  
  // Get all CRUD permissions
  const crud = canPerformCRUD("app_customer");
  // Returns: { create: true, view: true, update: false, delete: false }
  
  return (
    <div>
      {canCreate && <button>Create</button>}
      {hasAccess && <CustomerList />}
    </div>
  );
}
```

## Module Mapping Reference

### Main Routes

| Route | Module |
|-------|--------|
| `/dashboard` | None (all users) |
| `/manage-samples` | `app_dynamicformentry` |
| `/manage-requests` | `app_dynamicrequestentry` |
| `/sample-log` | `app_dynamicformentry` |
| `/request-log` | `app_dynamicrequestentry` |
| `/customers` | `app_customer` |
| `/manage-users` | `app_user` |
| `/system` | `app_user` |
| `/reports` | `app_dynamicformentry` |
| `/setup` | `app_dynamicformentry` |
| `/help-center` | None (all users) |
| `/account-settings` | None (all users) |

### Setup Tabs

| Tab | Module |
|-----|--------|
| Analysis | `app_analysis` |
| Functions | `app_customfunction` |
| Instruments | `app_instrument` |
| Inventories | `app_inventory` |
| Lists | `app_list` |
| Products | `app_product` |
| Sample Forms | `app_sampleform` |
| Request Forms | `app_requestform` |
| Test Methods | `app_testmethod` |
| Units | `app_unit` |
| Events | None (all users) |

## Example: Updating a Page

Here's a complete example of updating a page to use permissions:

```jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navigate } from "react-router-dom";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import apiClient from "../../api/apiClient";
import TableMui from "../../mui/TableMui";

const ManageSamples = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_dynamicformentry");
  
  // Redirect if no view permission
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }
  
  const [data, setData] = useState([]);
  
  useEffect(() => {
    fetchData();
  }, []);
  
  const columns = [
    { field: "name", headerName: "Name", minWidth: 150, flex: 1 },
    {
      field: "actions",
      headerName: "Action",
      renderCell: (params) => (
        <div>
          {canEdit && (
            <button onClick={() => navigate(`/edit/${params.row.id}`)}>
              Edit
            </button>
          )}
          {canDelete && (
            <button onClick={() => handleDelete(params.row.id)}>
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];
  
  return (
    <div>
      <div className="flex justify-between">
        <h1>Manage Samples</h1>
        
        {/* Only show create button if user has create permission */}
        <PermissionGate module="app_dynamicformentry" action="create">
          <button onClick={() => navigate("/manage-samples/new")}>
            Add New Sample
          </button>
        </PermissionGate>
      </div>
      
      <TableMui rows={data} columns={columns} />
    </div>
  );
};

export default ManageSamples;
```

## Testing Permissions

To test the permission system:

1. Login with a user account
2. Select a role from the role selection modal
3. Check localStorage for `selectedRole`
4. Navigate to different pages - unauthorized pages should redirect to dashboard
5. Check if menu items are hidden based on permissions
6. Check if buttons (Create, Edit, Delete) are hidden/disabled based on permissions

## Troubleshooting

### Issue: All menu items showing for users without permissions

**Solution:** Check if `selectedRole` is properly set in localStorage after login.

### Issue: Page not redirecting when user lacks permission

**Solution:** Ensure you're checking `canView` at the top of the component and returning `<Navigate>`.

### Issue: Buttons still showing without permission

**Solution:** Wrap buttons with `<PermissionGate>` or use `{canCreate && <Button />}` pattern.

### Issue: Permissions not updating after role change

**Solution:** Clear localStorage and login again, or manually update `selectedRole` in localStorage.

## Best Practices

1. **Always check view permission at the page level** - Redirect users who don't have view access
2. **Use PermissionGate for UI elements** - Cleaner than inline conditionals
3. **Use usePermission hook for complex logic** - Get all permission checks in one place
4. **Keep module names consistent** - Follow the `app_<entity>` pattern
5. **Test with different roles** - Ensure permissions work correctly for all user types

## Adding New Modules

To add permissions for a new module:

1. Add the module to the route mapping in `src/utils/permissions.js`:
   ```js
   export const routeModuleMap = {
     "/my-new-page": "app_mynewmodule",
     // ...
   };
   ```

2. Add the module to the sidebar mapping in `src/layout/Sidebar.jsx`:
   ```js
   const menuModuleMap = {
     "/my-new-page": "app_mynewmodule",
     // ...
   };
   ```

3. Use the permission hook in your page:
   ```jsx
   const { canView, canCreate, canEdit, canDelete } = usePermission("app_mynewmodule");
   ```

## Support

For questions or issues with the permission system, check:
- `src/utils/permissions.js` - Core functions
- `src/hooks/usePermission.js` - Hook implementation
- `src/components/PermissionGate.jsx` - UI components
