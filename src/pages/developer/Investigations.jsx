import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box, TextField, Dialog, DialogActions, DialogContent, DialogTitle, Button, CircularProgress } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import useDebouncedSearch from "../../modules/DelayedSearch";
import usePermission from "../../hooks/usePermission";
import { Navigate } from "react-router-dom";

const Investigations = () => {
  const { canView, canEdit } = usePermission("app_investigation");

  // Redirect if user doesn't have view permission
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const { searchValue, delayedSearch, handleSearchChange } = useDebouncedSearch();

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedInvestigation, setSelectedInvestigation] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    corrective_actions: "",
    preventive_actions: "",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`investigations/?search=${encodeURIComponent(delayedSearch)}&page=${page}&page_size=${page_size}`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      const payload = response?.data || {};
      setData(payload.results || []);
      setRowCount(Number(payload.total_records || 0));
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [delayedSearch, paginationModel]);

  useEffect(() => {
    // Reset to first page when search changes
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [delayedSearch]);

  const handleGenerateFollowup = async (id) => {
    setLoading(true);
    try {
      const response = await apiClient.post(`investigations/${id}/generate_followup_sample/`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      const responseData = response.data;
      toast.success(
        `${responseData.message || "Follow-up sample generated successfully"} ${
          responseData.followup_sample_id ? `(ID: ${responseData.followup_sample_id})` : ""
        } ${
          responseData.parent_sample_id ? `(Parent ID: ${responseData.parent_sample_id})` : ""
        }`
      );
      fetchData();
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

  const handleEditClick = (investigation) => {
    setSelectedInvestigation(investigation);
    setFormData({
      corrective_actions: investigation.corrective_actions || "",
      preventive_actions: investigation.preventive_actions || "",
    });
    setEditModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await apiClient.patch(
        `investigations/${selectedInvestigation.id}/`,
        formData
      );
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      toast.success("Investigation updated successfully");
      setEditModalOpen(false);
      fetchData();
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
      toast.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const columns = [
    { field: "id", headerName: "ID", minWidth: 80, flex: 1 },
    { field: "sample", headerName: "Sample", minWidth: 100, flex: 1 },
    { field: "rejection_reason", headerName: "Rejection Reason", minWidth: 200, flex: 1 },
    {
      field: "rejected_at", headerName: "Rejected At", minWidth: 200, flex: 1, 
      // valueGetter: (params) => formatDate(params.rejected_at, "MMM DD, YYYY hh:mma")
    },
    { field: "corrective_actions", headerName: "Corrective Actions", minWidth: 200, flex: 1 },
    { field: "preventive_actions", headerName: "Preventive Actions", minWidth: 200, flex: 1 },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 250,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1}>
          <button
            className="bg_success px-3 rounded-full"
            size="small"
            onClick={() => handleGenerateFollowup(params?.row?.id)}
            title="Generate Follow-up Sample"
          >
            Generate Follow-up
          </button>
          {canEdit && (
          <IconButton
            className="bg_primary"
            size="small"
            onClick={() => handleEditClick(params?.row)}
            title="Edit Investigation"
          >
            <FaEdit />
          </IconButton>
          )}
        </Box>
      ),
    },
  ];

  return (
    <>
      <div>
        <div className="flex justify-between flex-wrap py-3">
          <div>
            <div className="mb-2">
              <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
                All Investigations
              </h1>
            </div>
          </div>
          <SearchInput
            onChange={handleSearchChange}
            placeholder="Search investigations..."
          />
        </div>
        <div className="flex justify-end py-2 text-sm text-gray-600">Total records: {rowCount}</div>
        <TableMui
          loading={loading}
          rows={data}
          columns={columns}
          rowCount={rowCount}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
        />
      </div>

      {/* Edit Modal */}
      <Dialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle className="text_primary">Edit Investigation</DialogTitle>
        <DialogContent>
          <div className="flex flex-col gap-4 pt-4">
            <TextField
              label="Corrective Actions"
              multiline
              rows={4}
              fullWidth
              value={formData.corrective_actions}
              onChange={(e) => handleFormChange("corrective_actions", e.target.value)}
              placeholder="Enter corrective actions..."
            />
            <TextField
              label="Preventive Actions"
              multiline
              rows={4}
              fullWidth
              value={formData.preventive_actions}
              onChange={(e) => handleFormChange("preventive_actions", e.target.value)}
              placeholder="Enter preventive actions..."
            />
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditModalOpen(false)} color="inherit">
            Cancel
          </Button>
          <button
            onClick={handleSave}
            variant="contained"
            color="primary"
            disabled={saving}
            className="bg_primary px-4 py-2 rounded-md text-white"
          >
            {saving ? <CircularProgress size={24} /> : "Save"}
          </button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default Investigations;
