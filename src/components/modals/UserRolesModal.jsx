import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  Checkbox,
  FormControlLabel,
  CircularProgress,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";

// Available application modules for role permissions
const MODULE_OPTIONS = [
  { label: "Manage Users", value: "app_user" },
  { label: "User Groups", value: "app_usergroup" },
  { label: "Test Method", value: "app_testmethod" },
  { label: "Analysis", value: "app_analysis" },
  { label: "Inspection", value: "incoming_material_sample_inspection" },
  { label: "Analysis Attachments", value: "app_analysisattachment" },
  { label: "Component", value: "app_component" },
  { label: "Function", value: "app_customfunction" },
  { label: "Instrument", value: "app_instrument" },
  { label: "Instrument History", value: "app_instrumenthistory" },
  { label: "Units", value: "app_unit" },
  { label: "Inventory", value: "app_inventory" },
  { label: "Stock", value: "app_stock" },
  { label: "Lists", value: "app_list" },
  { label: "Values", value: "app_value" },
  { label: "Sample Form", value: "app_sampleform" },
  { label: "Sample Field", value: "app_samplefield" },
  { label: "Manage Sample", value: "app_dynamicformentry" },
  { label: "Customer", value: "app_customer" },
  { label: "Request Form", value: "app_requestform" },
  { label: "Request Field", value: "app_requestfield" },
  { label: "Manage Request", value: "app_dynamicrequestentry" },
  { label: "Product", value: "app_product" },
  { label: "Product Analysis", value: "app_productsamplinggradeanalysis" },
  { label: "Sampling Point", value: "app_samplingpoint" },
  { label: "Grade", value: "app_grade" },
  { label: "Investigation", value: "app_investigation" },
  { label: "Preparation", value: "app_nicotineassayreport" },
];

const MODULE_ACTIONS = {
  default: [
    { key: "create", label: "Create" },
    { key: "view", label: "View" },
    { key: "update", label: "Update" },
    { key: "delete", label: "Delete" },
  ],

  app_dynamicrequestentry: [
    { key: "create", label: "Create" },
    { key: "view", label: "View" },
    { key: "update", label: "Update" },
    { key: "delete", label: "Delete" },
    { key: "receive", label: "Receive" },
    { key: "result_entry", label: "Result Entry" },
    { key: "release", label: "Release" },
    { key: "cancel_restore", label: "Cancel / Restore" },
    { key: "reactivate", label: "Reactivate" },
  ],

  app_dynamicformentry: [
    { key: "create", label: "Create" },
    { key: "view", label: "View" },
    { key: "update", label: "Update" },
    { key: "delete", label: "Delete" },
    { key: "receive", label: "Receive" },
    { key: "result_entry", label: "Result Entry" },
    { key: "release", label: "Release" },
    { key: "cancel_restore", label: "Cancel / Restore" },
    { key: "reactivate", label: "Reactivate" },
  ],

  app_inventory: [
    { key: "create", label: "Create" },
    { key: "view", label: "View" },
    { key: "update", label: "Update" },
    { key: "delete", label: "Delete" },
    { key: "consume_stock", label: "Consume Stock" },
  ],
};

const UserRolesModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [roleName, setRoleName] = useState("");
  const [users, setUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedModules, setSelectedModules] = useState([]);
  const [actions, setActions] = useState({}); // { [moduleValue]: { [actionKey]: boolean } }
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [roleDetail, setRoleDetail] = useState(null);
  const [loadingRole, setLoadingRole] = useState(false);
  const [errors, setErrors] = useState({
    roleName: "",
    selectedUsers: "",
    selectedModules: "",
  });

  // Initialize default actions when modules are selected
  useEffect(() => {
    if (!selectedModules.length) {
      setActions({});
      return;
    }

    setActions((prev) => {
      const updated = { ...prev };

      selectedModules.forEach((m) => {
        if (!updated[m.value]) {
          const moduleActions = MODULE_ACTIONS[m.value] || MODULE_ACTIONS.default;
          updated[m.value] = {};

          moduleActions.forEach((act) => {
            updated[m.value][act.key] = act.key === "view"; // view = true by default
          });
        }
      });

      // Clean up removed modules
      Object.keys(updated).forEach((key) => {
        if (!selectedModules.some((m) => m.value === key)) {
          delete updated[key];
        }
      });

      return updated;
    });
  }, [selectedModules]);

  // Reset form when modal opens in add mode
  useEffect(() => {
    if (!show) return;
    if (modalMode === "add") {
      setRoleName("");
      setSelectedUsers([]);
      setSelectedModules([]);
      setActions({});
      setRoleDetail(null);
      setErrors({ roleName: "", selectedUsers: "", selectedModules: "" });
    }
  }, [show, modalMode]);

  // Fetch all users
  useEffect(() => {
    if (!show) return;

    const fetchUsers = async () => {
      setLoadingUsers(true);
      try {
        const response = await apiClient.get("users/?all=true");
        if (!response.ok) throw new Error(extractErrorMessage(response?.data));
        setUsers(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        toast.error(err.message || "Failed to fetch users");
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, [show]);

  // Fetch role details in edit mode
  useEffect(() => {
    if (!show || modalMode !== "edit" || !data?.id) return;

    const fetchRole = async () => {
      setLoadingRole(true);
      try {
        const response = await apiClient.get(`roles/${data.id}/`);
        if (!response.ok) throw new Error(extractErrorMessage(response?.data));
        setRoleDetail(response.data);
        setRoleName(response.data?.name || "");
      } catch (err) {
        toast.error(err.message || "Failed to load role");
      } finally {
        setLoadingRole(false);
      }
    };
    fetchRole();
  }, [show, modalMode, data?.id]);

  // Prefill form in edit mode once roleDetail & users are available
  useEffect(() => {
    if (!show || modalMode !== "edit" || !roleDetail || !users.length) return;

    // Users
    const roleUsers = Array.isArray(roleDetail.users_detail) ? roleDetail.users_detail : [];
    const userIds = roleUsers.map((u) => (typeof u === "object" ? u.id : u)).filter(Boolean);
    const mappedUsers = users.filter((u) => userIds.includes(u.id));
    setSelectedUsers(mappedUsers);

    // Modules
    const perms = Array.isArray(roleDetail.permissions) ? roleDetail.permissions : [];
    const moduleValues = [...new Set(perms.map((p) => p.module).filter(Boolean))];
    const modulesMapped = MODULE_OPTIONS.filter((opt) => moduleValues.includes(opt.value));
    setSelectedModules(modulesMapped);

    // Build nested actions object
    const actionsByModule = {};

    modulesMapped.forEach((mod) => {
      const moduleActions = MODULE_ACTIONS[mod.value] || MODULE_ACTIONS.default;
      actionsByModule[mod.value] = {};

      moduleActions.forEach((act) => {
        actionsByModule[mod.value][act.key] = false;
      });
    });

    perms.forEach((perm) => {
      if (actionsByModule[perm.module]) {
        actionsByModule[perm.module][perm.action] = true;
      }
    });

    setActions(actionsByModule);
  }, [show, modalMode, roleDetail, users]);

  const validateFields = () => {
    const newErrors = {
      roleName: roleName.trim() ? "" : "Role name is required",
      selectedUsers: selectedUsers.length > 0 ? "" : "At least one user must be selected",
      selectedModules: selectedModules.length > 0 ? "" : "At least one module must be selected",
    };
    setErrors(newErrors);
    return Object.values(newErrors).every((e) => !e);
  };

  const canSubmit = useMemo(
    () =>
      !saving &&
      roleName.trim().length > 0 &&
      selectedUsers.length > 0 &&
      selectedModules.length > 0,
    [saving, roleName, selectedUsers, selectedModules]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateFields()) {
      toast.error("Please fill all required fields");
      return;
    }

    const permissions = [];

    selectedModules.forEach((m) => {
      const moduleActions = actions[m.value] || {};
      Object.entries(moduleActions).forEach(([key, enabled]) => {
        if (enabled) {
          permissions.push({
            module: m.value,
            action: key,
          });
        }
      });
    });

    const payload = {
      name: roleName.trim(),
      users: selectedUsers.map((u) => u.id),
      permissions,
    };

    setSaving(true);
    try {
      let response;
      if (modalMode === "edit" && (data?.id || roleDetail?.id)) {
        const id = data?.id || roleDetail?.id;
        response = await apiClient.patch(`roles/${id}/`, payload);
      } else {
        response = await apiClient.post("roles/", payload);
      }

      if (!response.ok) throw new Error(extractErrorMessage(response?.data));

      toast.success("Role saved successfully");
      onHide();
      fetchData?.();
    } catch (err) {
      toast.error(err.message || "Failed to save role");
    } finally {
      setSaving(false);
    }
  };

  if (!show) return null;

  const getUserLabel = (u) => u?.name || u?.username || u?.email || `User ${u?.id}`;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-[900px] min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            {modalMode === "add" ? "Add New User Role" : "Edit User Role"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer" onClick={onHide} />
        </div>

        <Box component="form" onSubmit={handleSubmit} noValidate className="mt-4">
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-220px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Role Name */}
            <TextField
              label="Role Name"
              variant="outlined"
              fullWidth
              value={roleName}
              onChange={(e) => {
                setRoleName(e.target.value);
                setErrors((prev) => ({ ...prev, roleName: e.target.value.trim() ? "" : "Required" }));
              }}
              error={!!errors.roleName}
              helperText={errors.roleName}
            />

            {/* Users */}
            <Autocomplete
              multiple
              value={selectedUsers}
              onChange={(_, value) => {
                setSelectedUsers(value);
                setErrors((prev) => ({
                  ...prev,
                  selectedUsers: value.length ? "" : "At least one user required",
                }));
              }}
              options={users}
              loading={loadingUsers}
              getOptionLabel={getUserLabel}
              isOptionEqualToValue={(opt, val) => opt.id === val.id}
              filterSelectedOptions
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Applied To (Users)"
                  error={!!errors.selectedUsers}
                  helperText={errors.selectedUsers}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loadingUsers && <CircularProgress color="inherit" size={16} />}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />

            {/* Modules */}
            <Autocomplete
              multiple
              value={selectedModules}
              onChange={(_, value) => {
                setSelectedModules(value);
                setErrors((prev) => ({
                  ...prev,
                  selectedModules: value.length ? "" : "At least one module required",
                }));
              }}
              options={MODULE_OPTIONS}
              getOptionLabel={(opt) => opt.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              filterSelectedOptions
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Available Privileges (Modules)"
                  error={!!errors.selectedModules}
                  helperText={errors.selectedModules}
                />
              )}
            />

            {/* Per-module permissions */}
            {selectedUsers.length > 0 && (
              <div className="col-span-2">
                <Typography variant="subtitle1" className="font-semibold mb-2">
                  Permissions
                </Typography>

                {(loadingRole && modalMode === "edit") && (
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                    <CircularProgress size={14} /> Loading permissions...
                  </div>
                )}

                <div className="space-y-4">
                  {selectedUsers.map((user) => (
                    <div key={user.id} className="p-3 border rounded-md">
                      <div className="font-bold text_primary mb-2">{getUserLabel(user)}</div>

                      <div className="flex flex-wrap gap-4">
                        {selectedModules.map((module) => {
                          const moduleActions =
                            MODULE_ACTIONS[module.value] || MODULE_ACTIONS.default;

                          return (
                            <div key={module.value} className="min-w-[220px] border p-3 rounded">
                              <Typography variant="subtitle2" className="font-semibold mb-2">
                                {module.label}
                              </Typography>
                              <div className="flex flex-wrap gap-1">
                                {moduleActions.map((action) => (
                                  <FormControlLabel
                                    key={action.key}
                                    control={
                                      <Checkbox
                                        checked={actions[module.value]?.[action.key] ?? false}
                                        onChange={() =>
                                          setActions((prev) => ({
                                            ...prev,
                                            [module.value]: {
                                              ...prev[module.value],
                                              [action.key]: !prev[module.value]?.[action.key],
                                            },
                                          }))
                                        }
                                        // disabled={action.key === "view"} // optional: lock view
                                      />
                                    }
                                    label={action.label}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Box mt={3} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={onHide}>
              Cancel
            </button>
            <button
              className="btn_primary"
              type="submit"
              disabled={saving || loadingRole}
            >
              {saving ? "Saving..." : "Save Role"}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default UserRolesModal;