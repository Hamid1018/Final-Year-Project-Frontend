import React, { useEffect, useMemo, useState } from "react";
import { TextField, Typography, Box, Checkbox, FormControlLabel } from "@mui/material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { processErrors } from "../../modules/handleErrors";
import LoadingOverlay from "../../mui/LoadingOverlay";

// Config keys expected from the API
const CONFIG_KEYS = [
  "max_name_length",
  "max_textarea_length",
  "max_records_table",
  "max_wrong_password_attempts",
  "min_password_length",
  "user_idle_time_minutes",
  "require_uppercase",
  "require_lowercase",
  "require_number",
  "require_special_char",
];

const labelMap = {
  max_name_length: "Maximum Characters of Name Fields",
  max_records_table: "Maximum Number of Records in Data Table",
  max_textarea_length: "Maximum Characters of Text Area Fields",
  max_wrong_password_attempts: "Maximum Number of Wrong Password Attempts",
  min_password_length: "Minimum Number of Characters in Password",
  user_idle_time_minutes: "User Idle Time (minutes)",
  require_uppercase: "Require Uppercase Letters",
  require_lowercase: "Require Lowercase Letters",
  require_number: "Require Numbers",
  require_special_char: "Require Special Characters",
};

const sectionOrder = [
  ["max_name_length", "max_records_table", "max_textarea_length"],
  [
    "max_wrong_password_attempts",
    "min_password_length",
    "user_idle_time_minutes",
  ],
  [
    "require_uppercase",
    "require_lowercase",
    "require_number",
    "require_special_char",
  ],
];

const Configuration = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // Map of key -> { id, key, value }
  const [configsMap, setConfigsMap] = useState({});
  const [originalMap, setOriginalMap] = useState({});

  // Fetch configurations
  useEffect(() => {
    let mounted = true;
    const fetchConfigs = async () => {
      setLoading(true);
      const response = await apiClient.get("configs/");
      if (!mounted) return;
      if (response.ok) {
        const list = Array.isArray(response.data) ? response.data : [];
        const filtered = list.filter((c) => CONFIG_KEYS.includes(c.key));
        const byKey = filtered.reduce((acc, item) => {
          acc[item.key] = { id: item.id, key: item.key, value: String(item.value ?? "") };
          return acc;
        }, {});
        // Ensure all expected keys exist, even if backend missed any
        CONFIG_KEYS.forEach((k) => {
          if (!byKey[k]) byKey[k] = { id: undefined, key: k, value: "" };
        });
        setConfigsMap(byKey);
        setOriginalMap(JSON.parse(JSON.stringify(byKey)));
      } else {
        toast.error("Failed to load configurations");
        if (response?.data) processErrors(response.data);
      }
      setLoading(false);
    };
    fetchConfigs();
    return () => {
      mounted = false;
    };
  }, []);

  const hasChanges = useMemo(() => {
    const keys = CONFIG_KEYS;
    for (const k of keys) {
      const curr = configsMap?.[k]?.value ?? "";
      const orig = originalMap?.[k]?.value ?? "";
      if (String(curr) !== String(orig)) return true;
    }
    return false;
  }, [configsMap, originalMap]);

  const handleChange = (key, newValue) => {
    setConfigsMap((prev) => ({
      ...prev,
      [key]: { ...prev[key], value: newValue },
    }));
  };

  const handleCancel = () => {
    setConfigsMap(JSON.parse(JSON.stringify(originalMap)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasChanges) return;

    // Build payload: { configs: [ { id, value } ] }
    const payload = {
      configs: CONFIG_KEYS.map((k) => ({
        id: configsMap[k]?.id,
        value: String(configsMap[k]?.value ?? ""),
      })),
    };

    setSaving(true);
    const response = await apiClient.patch("configs/bulk-update/", payload);
    if (response.ok) {
      toast.success("Configurations updated successfully");
      // Update originals to current
      setOriginalMap(JSON.parse(JSON.stringify(configsMap)));
    } else {
      toast.error("Failed to update configurations");
      if (response?.data) processErrors(response.data);
    }
    setSaving(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="p-6 rounded-xl bg-white shadow">
        <div className="flex items-center gap-2 pb-2">
          <Typography variant="h6" className="font-semibold">
            General Configurations
          </Typography>
          {loading && <LoadingOverlay />}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <TextField
            label={labelMap.max_name_length}
            type="number"
            fullWidth
            value={configsMap?.max_name_length?.value ?? ""}
            onChange={(e) => handleChange("max_name_length", e.target.value)}
            inputProps={{ min: 0 }}
          />
          <TextField
            label={labelMap.max_records_table}
            type="number"
            fullWidth
            value={configsMap?.max_records_table?.value ?? ""}
            onChange={(e) => handleChange("max_records_table", e.target.value)}
            inputProps={{ min: 1 }}
          />
          <TextField
            label={labelMap.max_textarea_length}
            type="number"
            fullWidth
            value={configsMap?.max_textarea_length?.value ?? ""}
            onChange={(e) => handleChange("max_textarea_length", e.target.value)}
            inputProps={{ min: 0 }}
          />
        </div>

        <Typography variant="h6" className="pb-2 font-semibold pt-5">
          Profile
        </Typography>

        <div className="grid lg:grid-cols-2 gap-6">
          <TextField
            label={labelMap.max_wrong_password_attempts}
            type="number"
            fullWidth
            value={configsMap?.max_wrong_password_attempts?.value ?? ""}
            onChange={(e) =>
              handleChange("max_wrong_password_attempts", e.target.value)
            }
            inputProps={{ min: 0 }}
          />
          <TextField
            label={labelMap.min_password_length}
            type="number"
            fullWidth
            value={configsMap?.min_password_length?.value ?? ""}
            onChange={(e) => handleChange("min_password_length", e.target.value)}
            inputProps={{ min: 1 }}
          />
          <TextField
            label={labelMap.user_idle_time_minutes}
            type="number"
            fullWidth
            value={configsMap?.user_idle_time_minutes?.value ?? ""}
            onChange={(e) =>
              handleChange("user_idle_time_minutes", e.target.value)
            }
            inputProps={{ min: 0 }}
          />
        </div>

        <Typography variant="h6" className="pb-2 font-semibold pt-5">
          Password Policy
        </Typography>

        <div className="grid lg:grid-cols-2 gap-6">
          <FormControlLabel
            control={
              <Checkbox
                checked={configsMap?.require_uppercase?.value === "true"}
                onChange={(e) =>
                  handleChange("require_uppercase", e.target.checked ? "true" : "false")
                }
              />
            }
            label={labelMap.require_uppercase}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={configsMap?.require_lowercase?.value === "true"}
                onChange={(e) =>
                  handleChange("require_lowercase", e.target.checked ? "true" : "false")
                }
              />
            }
            label={labelMap.require_lowercase}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={configsMap?.require_number?.value === "true"}
                onChange={(e) =>
                  handleChange("require_number", e.target.checked ? "true" : "false")
                }
              />
            }
            label={labelMap.require_number}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={configsMap?.require_special_char?.value === "true"}
                onChange={(e) =>
                  handleChange("require_special_char", e.target.checked ? "true" : "false")
                }
              />
            }
            label={labelMap.require_special_char}
          />
        </div>

        <Box mt={5} className="flex justify-end gap-3">
          <button
            className="btn_outline_primary"
            type="button"
            onClick={handleCancel}
            disabled={loading || saving || !hasChanges}
          >
            Cancel
          </button>
          <button
            className="btn_primary"
            type="submit"
            disabled={loading || saving || !hasChanges}
          >
            {saving ? "Saving..." : "Submit"}
          </button>
        </Box>
      </div>
    </form>
  );
};

export default Configuration;
