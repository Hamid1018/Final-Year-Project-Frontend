import React, { useState, useEffect } from "react";
import {
  Popover,
  TextField,
  Button,
  CircularProgress,
  Autocomplete,
} from "@mui/material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import { store } from "../../redux/store";

export default function SelectTemplateModal({
  show,
  onHide,
  sampleId,
  requestId,
  mode,
}) {
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`report-templates/`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setTemplates(response?.data || []);
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (show) {
      fetchTemplates();
    }
  }, [show]);

  const handleSave = async () => {
    if (!selectedTemplate) {
      toast.error("Please select a template");
      return;
    }

    setLoading(true);
    try {
      const token = store?.getState()?.auth?.token;
      let res;
      if (mode === "request") {
        res = await apiClient.axiosInstance.get(
          `render-request-report/?template_id=${selectedTemplate.id}&request_entry_id=${requestId}`,
          {
            responseType: "blob",
            headers: {
              Authorization: `Token ${token}`,
            },
          }
        );
      } else {
        res = await apiClient.axiosInstance.get(
          `reports/render/?template_id=${selectedTemplate.id}&sample_id=${sampleId}&download=${true}`,
          {
            responseType: "blob",
            headers: {
              Authorization: `Token ${token}`,
            },
          }
        );
      }
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");

      toast.success("Report generated successfully");
      onHide();
      setSelectedTemplate(null);
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setSelectedTemplate(null);
    onHide();
  };

  const open = Boolean(show);

  return (
    <Popover
      open={open}
      anchorEl={show}
      onClose={handleCancel}
      anchorOrigin={{
        vertical: "bottom",
        horizontal: "right",
      }}
      transformOrigin={{
        vertical: "top",
        horizontal: "right",
      }}
      PaperProps={{
        className: "p-4 rounded-2xl shadow-lg w-80",
      }}
    >
      <div className="flex flex-col gap-4">
        <h3 className="text-lg font-semibold text-gray-800">
          Select Report Template
        </h3>

        <Autocomplete
          options={templates}
          value={selectedTemplate}
          onChange={(event, newValue) => setSelectedTemplate(newValue)}
          getOptionLabel={(option) => option.name || "Unnamed Template"}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Template"
              variant="outlined"
              placeholder="Select a template"
              error={!selectedTemplate}
              helperText={!selectedTemplate ? "Please select a template" : ""}
            />
          )}
          loading={loading}
          disabled={loading}
        />

        <div className="flex justify-end gap-2">
          <Button
            variant="outlined"
            sx={{
              color: "red",
              borderColor: "red",
              "&:hover": {
                backgroundColor: "red",
                color: "white",
                borderColor: "darkred",
              },
            }}
            onClick={handleCancel}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={loading || !selectedTemplate}
            startIcon={
              loading ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            {loading ? "Generating..." : "Generate Report"}
          </Button>
        </div>
      </div>
    </Popover>
  );
}
