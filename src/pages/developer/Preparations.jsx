import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box, TextField, Dialog, DialogActions, DialogContent, DialogTitle, Button, CircularProgress } from "@mui/material";
import { FaEdit, FaEye } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate, handleDelete } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import useDebouncedSearch from "../../modules/DelayedSearch";
import usePermission from "../../hooks/usePermission";
import { Navigate, useNavigate } from "react-router-dom";
import { store } from "../../redux/store";
import PreparationViewModal from "../../components/modals/PreparationViewModal";

const Preparations = () => {
  const { canView, canEdit, canDelete, canCreate } = usePermission("app_nicotineassayreport");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [fullPreparations, setFullPreparations] = useState([]); // Store full prep objects
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPrep, setSelectedPrep] = useState(null);
  const [rowCount, setRowCount] = useState(0);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const { delayedSearch, handleSearchChange } = useDebouncedSearch();
  const [selectedIds, setSelectedIds] = useState([]);
  const [rowSelectionModel, setRowSelectionModel] = useState({
    type: "include",
    ids: new Set(),
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`nicotine-assay/?search=${encodeURIComponent(delayedSearch)}&page=${page}&page_size=${page_size}`);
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
      const results = payload.results || payload || [];
      
      // Store full preparation objects for edit
      setFullPreparations(results);
      
      // Only show the latest report from each preparation
      const latestReports = results
        .filter(prep => prep.reports && Array.isArray(prep.reports) && prep.reports.length > 0)
        .map(prep => ({
          ...prep.reports[prep.reports.length - 1], // Get the latest report
          parent_prep_id: prep.id,
          parent_prep_id_string: prep.prep_id,
        }));
      
      setData(latestReports);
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

  useEffect(() => {
    const selectedIdsArray = Array.from(rowSelectionModel.ids);
    setSelectedIds(selectedIdsArray);
  }, [rowSelectionModel]);

  // Redirect if user doesn't have view permission
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const fetchPDF = async (prep_id) => {
    setLoading(true);
    try {
      const token = store?.getState()?.auth?.token;
      const response = await apiClient.axiosInstance.get(`preparations/label-pdf/?prep_id=${prep_id}`, {
        responseType: "blob",
        headers: {
          Authorization: `Token ${token}`,
        },
      });

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");

    } catch (error) {
      let errMsg = "An unexpected error occurred. Please try again later.";
      
      if (error?.response) {
        // Handle blob error responses
        const errorBlob = error.response.data;
        if (errorBlob && errorBlob.type === "application/json") {
          const reader = new FileReader();
          reader.readAsText(errorBlob);
          reader.onload = () => {
            try {
              const errorData = JSON.parse(reader.result);
              const message = errorData?.detail || errorData?.message || errorData?.error || errMsg;
              toast.error(message);
            } catch {
              toast.error(errMsg);
            }
          };
          return;
        }
      }
      
      if (error?.message) {
        errMsg = error.message;
      }
      
      toast.error(errMsg);
      console.log(errMsg);

    } finally {
      setLoading(false);
    }
  };

 

  

  const columns = [
    { field: "id", headerName: "ID", minWidth: 80, flex: 0.5 },
    { field: "prep_id", headerName: "Preparation ID", minWidth: 150, flex: 1 },
    {
      field: "prep_type", headerName: "Preparation Type", minWidth: 150, flex: 1,
      valueGetter: (params) => {
        const typeMap = {
          MPA: "Phase A",
          MPB: "Phase B",
          MPC: "Phase C",
          MPS: "Solvent and Solution",
        };
        return typeMap[params] || params;
      }
    },
    {
      field: "prep_sub_type", headerName: "Sub-Type", minWidth: 140, flex: 1,
      valueGetter: (params) => {
        const subMap = {
          PSS: "Solvent Solution",
          NSS: "Nicotine Standard",
        };
        return subMap[params] || params;
      }
    },
    { field: "expiry_days", headerName: "Expiry Days", minWidth: 110, flex: 0.8 },
    {
      field: "expiry_date", headerName: "Expiry Date", minWidth: 140, flex: 1,
      valueGetter: (params) => formatDate(params, "MMM DD, YYYY")
    },
    { field: "volume_prepared", headerName: "Volume Prepared", minWidth: 130, flex: 1 },
    { field: "ammonium_acetate_weight", headerName: "Ammonium Acetate (g)", minWidth: 160, flex: 1 },
    { field: "pH_reading", headerName: "pH Reading", minWidth: 100, flex: 0.8 },
    {
      field: "created_at", headerName: "Created At", minWidth: 180, flex: 1,
      valueGetter: (params) => formatDate(params?.created_at, "MMM DD, YYYY hh:mma")
    },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 150,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1}>
          <IconButton
            className="bg_success"
            size="small"
            onClick={() => {
              const fullPrep = fullPreparations.find(p => p.id === params.row.parent_prep_id);
              setSelectedPrep(fullPrep);
              setShowViewModal(true);
            }}
            title="View Details"
          >
            <FaEye />
          </IconButton>
          {canEdit && (
          <IconButton
            className="bg_primary"
            size="small"
            onClick={() => {
              // Find the full preparation object
              const fullPrep = fullPreparations.find(p => p.id === params.row.parent_prep_id);
              navigate(`/preparations/${params?.row?.parent_prep_id}/edit`, {
                state: { data: fullPrep }
              });
            }}
            title="Edit Preparation"
          >
            <FaEdit />
          </IconButton>
          )}
          {canDelete && (
            <IconButton
              className="bg_danger"
              size="small"
              onClick={() =>
                handleDelete(
                  `nicotine-assay/${params?.row?.parent_prep_id}/`,
                  fetchData,
                  setLoading
                )
              }
            >
              <DeleteOutline />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];
  const hasMPA = data.some((d) => d.prep_type === "MPA");
  const hasMPB = data.some((d) => d.prep_type === "MPB");
  const hasMPC = data.some((d) => d.prep_type === "MPC");
  const hasMPS = data.some((d) => d.prep_type === "MPS");
  const hasAll = hasMPA && hasMPB && hasMPC && hasMPS;
  return (
    <>
      <div>
        <div className="flex justify-between flex-wrap py-3">
          <div>
            <div className="mb-2">
              <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
                All Preparations
              </h1>
            </div>
          </div>
          <SearchInput
            onChange={handleSearchChange}
            placeholder="Search preparations..."
          />
          <div className="flex gap-3">

          <button
            className="btn btn_success my-2"
            onClick={() => {
              if (selectedIds.length === 0) {
                toast.error("Please select a preparation to print Label.");
                return;
              }
              else if (selectedIds.length > 1) {
                toast.error("Please select only one preparation to print Label.");
                return;
              } else {
                // Find the selected row to get the main preparation prep_id
                const selectedRow = data.find(d => d.id === selectedIds[0]);
                if (selectedRow && selectedRow.parent_prep_id_string) {
                  fetchPDF(selectedRow.parent_prep_id_string);
                } else {
                  toast.error("Preparation ID not found");
                }
              }
            }}
          >
            Print Label
          </button>
          {canCreate && (
          
          <button
              className="btn btn_primary my-2"
              onClick={() => navigate(`/preparations/new`)}
            >
              Add New Preparation
            </button>
              )}
              </div>
        </div>
        <div className="flex justify-end py-2 text-sm text-gray-600">Total records: {rowCount}</div>
        <TableMui
          loading={loading}
          rows={data}
          columns={columns}
          rowCount={rowCount}
          checkboxSelection
          rowSelectionModel={rowSelectionModel}
          onRowSelectionModelChange={(newModel) => {
            setRowSelectionModel(newModel);
          }}
          getRowId={(row) => row.id}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
        />
      </div>

      {showViewModal && (
        <PreparationViewModal
          show={showViewModal}
          onHide={() => {
            setShowViewModal(false);
            setSelectedPrep(null);
          }}
          data={selectedPrep}
        />
      )}
    </>
  );
};

export default Preparations;
