import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from "@mui/material";
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { FaEdit, FaCheck, FaTimes, FaEye } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate, handleDelete } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import useDebouncedSearch from "../../modules/DelayedSearch";
import usePermission from "../../hooks/usePermission";
import { Navigate, useNavigate } from "react-router-dom";
import DoneAllIcon from '@mui/icons-material/DoneAll';

const Inspections = () => {
  const { canView, canEdit, canDelete, canCreate } = usePermission("incoming_material_sample_inspection");
 
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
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
      const response = await apiClient.get(`inspections/?search=${encodeURIComponent(delayedSearch)}&page=${page}&page_size=${page_size}`);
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

      setData(results);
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

  const handleApprove = async (id) => {
      // if (!decision) {
      //   toast.warning("Please select a decision first");
      //   return;
      // }
  
      // const payload = { decision };
      // if (decision === "partial") {
      //   if (!acceptedQuantity || acceptedQuantity <= 0) {
      //     toast.warning("Please enter a valid accepted quantity");
      //     return;
      //   }
      //   payload.accepted_quantity = Number(acceptedQuantity);
      // }
  
      setLoading(true);
      try {
        const response = await apiClient.post(`inspections/${id}/approve/`);
        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data) || "Update failed");
          return;
        }
        toast.success("Inspection decision updated successfully");
        fetchData();
      } catch (error) {
        toast.error(error?.message || "An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    fetchData();
  }, [delayedSearch, paginationModel]);

  useEffect(() => {
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [delayedSearch]);

  useEffect(() => {
    const selectedIdsArray = Array.from(rowSelectionModel.ids);
    setSelectedIds(selectedIdsArray);
  }, [rowSelectionModel]);

  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const columns = [
    { field: "inspection_sheet_no", headerName: "Inspection Sheet No", minWidth: 150, flex: 1 },
    { field: "grn_number", headerName: "GRN Number", minWidth: 150, flex: 1 },
    { field: "vendor_lot_number", headerName: "Vendor Lot Number", minWidth: 150, flex: 1 },
    {
      field: "material_name",
      headerName: "Material",
      minWidth: 150,
      flex: 1,
    },
    { field: "received_total_number", headerName: "Received Total", minWidth: 120, flex: 0.8 },
    {
      field: "clarity",
      headerName: "Clarity",
      minWidth: 120,
      flex: 0.8,
      valueGetter: (params) => params === "clear" ? "Clear" : params === "not_clear" ? "Not Clear" : params,
    },
    { field: "sampled_by", headerName: "Sampled By", minWidth: 130, flex: 1 },
    {
      field: "checked_sign_date",
      headerName: "Checked Date",
      minWidth: 140,
      flex: 1,
      valueGetter: (params) => formatDate(params, "MMM DD, YYYY"),
    },
    { field: "approved_by", headerName: "Approved By", minWidth: 130, flex: 1 },
    {
      field: "approved_sign_date",
      headerName: "Approved Date",
      minWidth: 140,
      flex: 1,
      valueGetter: (params) => formatDate(params, "MMM DD, YYYY"),
    },
    {
      field: "created_at",
      headerName: "Created At",
      minWidth: 180,
      flex: 1,
      valueGetter: (params) => formatDate(params?.created_at, "MMM DD, YYYY hh:mma"),
    },
      {
        field: "generated_report_url",
        headerName: "Generated Report",
        minWidth: 160,
        flex: 1,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          const url = params?.row?.generated_report_url;
          return url ? (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PictureAsPdfIcon />}
              onClick={(e) => {
                e.stopPropagation();
                window.open(url, "_blank", "noopener,noreferrer");
              }}
              sx={{ borderRadius: "8px", textTransform: "none", px: 1.5 }}
            >
              Open PDF
            </Button>
          ) : (
            "N/A"
          );
        },
      },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 250,
      flex: 1.5,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1}>
          <IconButton
            className="bg_success"
            size="small"
            onClick={() => navigate(`/inspections/${params?.row?.inspection_sheet_no}`)}
            title="View Inspection"
          >
            <FaEye />
          </IconButton>
          {canEdit && (
            <IconButton
              className="bg_primary"
              size="small"
              onClick={() => {
                navigate(`/inspections/${params?.row?.inspection_sheet_no}/edit`, {
                  state: { data: params.row }
                });
              }}
              title="Edit Inspection"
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
                  `inspections/${params?.row?.inspection_sheet_no}/`,
                  fetchData,
                  setLoading
                )
              }
            >
              <DeleteOutline />
            </IconButton>
          )}
            <IconButton
              className="bg_primary"
              size="small"
              onClick={() =>
                handleApprove(params?.row?.inspection_sheet_no)
              }
            >
              <DoneAllIcon />
            </IconButton>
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
                All Inspections
              </h1>
            </div>
          </div>
          <SearchInput
            onChange={handleSearchChange}
            placeholder="Search inspections..."
          />
          <div className="flex gap-3">
            {canCreate && (
              <button
                className="btn btn_primary my-2"
                onClick={() => navigate(`/inspections/new`)}
              >
                Add New Inspection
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
          // checkboxSelection
          rowSelectionModel={rowSelectionModel}
          onRowSelectionModelChange={(newModel) => {
            setRowSelectionModel(newModel);
          }}
          getRowId={(row) => row.inspection_sheet_no}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
        />
      </div>

    </>
  );
};

export default Inspections;
