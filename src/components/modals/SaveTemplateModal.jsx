import React, { useState, useEffect } from "react";
import {
  Popover,
  TextField,
  Button,
  CircularProgress,
  Typography,
  Box,
} from "@mui/material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { RxCross1 } from "react-icons/rx";
import { useNavigate } from "react-router-dom";

export default function SaveTemplateModal({
  show,
  onHide,
  html,
  css,
  fields,
  sqlQuery,
  reportNameAndId = {},
}) {
  const navigate = useNavigate();
  const [name, setName] = useState(reportNameAndId?.name || "");
  const [description, setDescription] = useState(
    reportNameAndId?.description || ""
  );
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setLoading(true);
    try {
      let res;
      if (reportNameAndId?.Id) {
        res = await apiClient.patch(
          `report-templates/${reportNameAndId?.Id}/`,
          {
            name: name,
            description: description,
            raw_html_content: html,
            jinja_html_content: html,
            css_content: css,
            sql_query: sqlQuery,
            parameters: {
              sample_id: "int",
            },
            output_format: "pdf",
          }
        );
      } else {
        res = await apiClient.post(`reports/templates/`, {
          name: name,
          description: description,
          raw_html_content: html,
          jinja_html_content: html,
          css_content: css,
          sql_query: sqlQuery,
          parameters: {
              sample_id: "int",
            },
          output_format: "pdf",
        });
      }
      if (!res.ok) {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to fetch results"
        );
        return;
      }
      toast.success("Template saved successfully");
      navigate("/reports");
      onHide();
    } catch (err) {
      toast.error(err?.message || "Failed to fetch results");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[400px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}

        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            Save Template
          </Typography>
          <RxCross1
            className="text-2xl cursor-pointer text-white"
            onClick={onHide}
          />
        </div>

        {/* Form */}
        <Box className="p-6">
          <div className="grid grid-cols-1 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Name */}
            <TextField
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            {/* Description */}
            <TextField
              name="description"
              label="Description"
              multiline
              rows={3}
              variant="outlined"
              fullWidth
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Footer */}
          <Box mt={2} className="flex justify-end gap-3">
            <button
              className="btn_outline_primary"
              type="button"
              onClick={onHide}
            >
              Cancel
            </button>
            <button
              className="btn_primary"
              type="button"
              disabled={loading}
              onClick={() => handleSave()}
            >
              {loading ? <CircularProgress color="white" size={24} /> : "Save"}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
}
