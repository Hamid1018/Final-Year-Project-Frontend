import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import ActionDropdown from "../../components/ActionDropdown";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import { FaArrowTrendUp } from "react-icons/fa6";
import CloseIcon from "@mui/icons-material/Close";
import { IconButton, Box } from "@mui/material";
import { FaEdit, FaEye } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, handleDelete } from "../../modules/helpers";
import SelectTemplateModal from "../../components/modals/SelectTemplateModal";
import SearchInput from "../../components/SearchInput";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";

const ManageRequests = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_dynamicrequestentry");

  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const [selectedIds, setSelectedIds] = useState([]);
  const [rowSelectionModel, setRowSelectionModel] = useState({
    type: "include",
    ids: new Set(),
  });

  const [show, setShow] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [Stats, setStats] = useState({});
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [search, setSearch] = useState("");
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`request-entries/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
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

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`request-entries/stats/`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setStats(response?.data);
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
    fetchStats();
  }, [search, paginationModel]);

  const columns = [
    {
      field: "id",
      headerName: "Request ID",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "logged_by_name",
      headerName: "Logged By",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "created_at",
      headerName: "Requested Date/Time",
      minWidth: 150,
      flex: 1,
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
          {canView && (
            <IconButton
              className="bg_success"
              size="small"
              onClick={() => navigate(`/request-details/${params?.row?.id}`)}
            >
              <FaEye />
            </IconButton>
          )}
          {canEdit && (
            <IconButton
              className="bg_primary"
              size="small"
              onClick={() => navigate(`/manage-requests/edit/${params?.row?.id}`)}
            >
              <FaEdit />
            </IconButton>
          )}
          {/* {canDelete && (
            <IconButton
              className="bg_danger"
              size="small"
              onClick={() =>
                handleDelete(
                  `request-entries/${params?.row?.id}/`,
                  fetchData,
                  setLoading
                )
              }
            >
              <DeleteOutline />
            </IconButton>
          )} */}
        </Box>
      ),
    },
  ];
const actions = [
  { name: "Received", value: "received" },
  { name: "Cancelled", value: "cancelled" },
  { name: "Restored", value: "restored" },
  { name: "Rejected", value: "rejected" },
  { name: "Released", value: "release" },
  { name: "Initiated", value: "initiated" }
];

  const handleAction = async ({ action, analyst }) => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one request.");
      return;
    }

    if (action === "assign_analyst" && !analyst) {
      toast.error("Please select an analyst.");
      return;
    }

    setLoading(true);
    try {
      const payload =
        action === "assign_analyst"
          ? { ids: selectedIds, status: action, analyst_id: analyst }
          : { ids: selectedIds, status: action };

      const response = await apiClient.post(`request-entries/update_status/`, payload);
      
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      toast.success("Status updated successfully");
      fetchData();
      fetchStats();
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setLoading(false);
    }
  };
  const stats = [
    {
      title: "Total Requests",
      value: Stats?.total_requests?.count || 0,
      percentage: -2,
    },
    {
      title: "Received Requests",
      value: Stats?.received?.count || 0,
      percentage: Stats?.received?.percentage || 0,
    },
    {
      title: "Initiated Requests",
      value: Stats?.initiated?.count || 0,
      percentage: Stats?.initiated?.percentage || 0,
    },
    {
      title: "Authorized Requests",
      value: Stats?.authorized?.count || 0,
      percentage: Stats?.authorized?.percentage || 0,
    },
  ];
  useEffect(() => {
    const selectedIdsArray =
      rowSelectionModel.type === "include"
        ? Array.from(rowSelectionModel.ids)
        : data
            .map((row) => row.id)
            .filter((id) => !rowSelectionModel.ids.has(id));
    setSelectedIds(selectedIdsArray);
  }, [rowSelectionModel]);
  return (
    <>
      <div>
        <div className="flex justify-between flex-wrap py-3">
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
              Manage Request
            </h1>
            {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
              <span>Goal: {""}</span>
              Track sprint execution, backlog quality, and scope evolution.
            </p> */}
          </div>
          <div className="flex flex-row justify-end gap-4 items-center">
            <SearchInput onChange={(val) => setSearch(val)} />
            <PermissionGate module="app_dynamicrequestentry" action="update">
              <span>
                <ActionDropdown actions={actions} onSelect={handleAction} />
              </span>
            </PermissionGate>

            <PermissionGate module="app_dynamicrequestentry" action="view">
              <button
                className="btn btn_primary my-2"
                onClick={() => {
                  if(selectedIds.length === 0){
                    toast.error("Please select a request to print label.");
                    return;
                  }
                   else if (selectedIds.length > 1){
                    toast.error("Please select only one request to print label.");
                    return;
                  } else {
                    setShowTemplateModal(true);
                  }
                }}
              >
                Print Label
              </button>
            </PermissionGate>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4 py-5 border-t-[0.5px] border-[#CDCDCD]">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="flex flex-col justify-center p-5  bg-white border-2 rounded-xl lg:col-span-1 sm:col-span-2 col-span-4"
            >
              <div>
                <h2 className=" font-sans font-normal text-lg leading-5 tracking-normal text-black">
                  {stat.title}
                </h2>
              </div>
              <div className="flex justify-between mt-4">
                <p className=" font-semibold text-2xl ">
                  {Number(stat.value).toLocaleString()}
                </p>
                {stat.percentage > -1 && <div className="flex items-center gap-1 font-sans font-normal text-[12px] leading-4 tracking-normal text-black">
                  {stat.percentage}%
                  {/* <FaArrowTrendUp className="text-lg" /> */}
                </div>}
              </div>
            </div>
          ))}
        </div>
        <TableMui
          rows={data || []}
          columns={columns}
          checkboxSelection
          loading={loading}
          rowSelectionModel={rowSelectionModel}
          onRowSelectionModelChange={(newModel) => {
            setRowSelectionModel(newModel);
          }}
          getRowId={(row) => row.id}
          rowCount={rowCount}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
        />
        {
        showTemplateModal && (
          <SelectTemplateModal
            show={showTemplateModal}
            onHide={() => {
              setShowTemplateModal(false);
            }}
            requestId={Number(selectedIds)}
            mode="request"
          />
        )
      }
      </div>
    </>
  );
};

export default ManageRequests;
