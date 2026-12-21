import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box, Button, Chip } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { DeleteOutline, CheckCircleOutline, CancelOutlined } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, handleDelete } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import Swal from "sweetalert2";

const InstrumentIntegrations = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_instrument");

  if (false && !canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [search, setSearch] = useState("");
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(
        `instruments-integration/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`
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

      const payload = response?.data || {};
      setData(payload.results || []);
      setRowCount(Number(payload.total_records || 0));
    } catch (error) {
      toast.error(error?.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, paginationModel]);

  const handleReviewAction = async (row, action) => {
    const confirmResult = await Swal.fire({
      title: action === "approve" ? "Approve integration?" : "Reject integration?",
      text: action === "approve"
        ? "This will submit the approval review for the selected record."
        : "This will mark the selected record as rejected.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: action === "approve" ? "Approve" : "Reject",
      reverseButtons: true,
      customClass: {
        confirmButton: "btn_primary",
        cancelButton: "btn_outline",
      },
    });

    if (confirmResult.isDismissed) {
      return;
    }

    if (action === "approve") {
      try {
        const statusResponse = await apiClient.get(`sample-entries/check-status/${row.id}/`);
        if (!statusResponse.ok) {
          toast.error(extractErrorMessage(statusResponse?.data) || "Unable to verify sample status");
          return;
        }

        const isProcessed = statusResponse.data === true || statusResponse.data === "true";
        if (isProcessed) {
          toast.warning("This sample has already been processed (Completed, Rejected, or Released).");
          return;
        }
      } catch (error) {
        toast.error(error?.message || "Unable to verify sample status");
        return;
      }
    }

    try {
      const response = await apiClient.post(`instruments-integration/${row.id}/review/`, { action });
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data) || `Unable to ${action} the record`);
        return;
      }
      toast.success(`Record ${action === "approve" ? "approved" : "rejected"} successfully`);
      fetchData();
    } catch (error) {
      toast.error(error?.message || `Unable to ${action} the record`);
    }
  };

  const columns = [
    { field: "id", headerName: "ID", minWidth: 90, flex: 0.5 },
    { field: "sample_id", headerName: "Sample ID", minWidth: 120, flex: 1 },
    // {
    //   field: "instrument",
    //   headerName: "Instrument",
    //   minWidth: 180,
    //   flex: 1,
    //   valueGetter: (params) => params?.name || params?.instrument?.name || "N/A",
    // },
    { field: "analysis_name", headerName: "Analysis Name", minWidth: 180, flex: 1 },
    { field: "result", headerName: "Result", minWidth: 180, flex: 1 },
    {
      field: "status",
      headerName: "Status",
      minWidth: 140,
      flex: 1,
      renderCell: (params) => {
        const status = params?.row?.status || "pending";
        const color = status === "approved" ? "success" : status === "rejected" ? "error" : "default";
        return <Chip label={status?.toUpperCase() || "PENDING"} color={color} size="small" variant="outlined" />;
      },
    },
    // { field: "remarks", headerName: "Remarks", minWidth: 220, flex: 1.2 },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 360,
      flex: 1.3,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1} >
          {console.log(params)}
          <Button
            size="small"
            variant="outlined"
            color="success"
            startIcon={<CheckCircleOutline />}
            onClick={() => handleReviewAction(params.row, "approve")}
          >
            Approve
          </Button>
          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<CancelOutlined />}
            onClick={() => handleReviewAction(params.row, "reject")}
          >
            Reject
          </Button>
          {canEdit && (
            <IconButton
              className="bg_primary"
              size="small"
              onClick={() => navigate(`/instrument-integration/${params?.row?.id}/edit`, { state: { item: params.row, modalMode: "edit" } })}
            >
              <FaEdit />
            </IconButton>
          )}
          {canDelete && (
            <IconButton
              className="bg_danger"
              size="small"
              onClick={() => handleDelete(`instruments-integration/${params?.row?.id}/`, fetchData, setLoading)}
            >
              <DeleteOutline />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between py-3">
        <SearchInput onChange={(val) => setSearch(val)} />
        <PermissionGate module="app_instrument" action="create">
          <button className="btn btn_primary" onClick={() => navigate(`/instrument-integration/new`)}>
            Add Instrument Integration
          </button>
        </PermissionGate>
      </div>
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
  );
};

export default InstrumentIntegrations;
