import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import ActionDropdown from "../../components/ActionDropdown";
import { FaArrowTrendUp } from "react-icons/fa6";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import CloseIcon from "@mui/icons-material/Close";
import { IconButton, Box } from "@mui/material";
import { FaEdit, FaEye, FaFilePdf } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import SampleFormsModal from "../../components/modals/SampleFormsModal";
import AuthorizationModal from "../../components/modals/AuthorizationModal";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatLabel, handleDelete } from "../../modules/helpers";
import SelectTemplateModal from "../../components/modals/SelectTemplateModal";
import SearchInput from "../../components/SearchInput";
import { store } from "../../redux/store";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";

const ManageSamples = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete, check } = usePermission("app_dynamicformentry");

  // Redirect if no view permission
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
  const [showAuthorizationModal, setShowAuthorizationModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`sample-entries/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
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
      const response = await apiClient.get(`sample-entries/stats/`);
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
      headerName: "Sample ID",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "sample_text_id",
      headerName: "Sample Text ID",
      minWidth: 150,
      flex: 1,
    },
    // {
    //   field: "requestId",
    //   headerName: "Request ID",
    //   minWidth: 150,
    //   flex: 1,
    // },
    {
      field: "status",
      headerName: "Status",
      minWidth: 150,
      flex: 1,
      valueFormatter: (params) => formatLabel(params)
    },
    {
      field: "Product",
      headerName: "Product Name",
      minWidth: 200,
      flex: 1,
      renderCell: (params) => params.row?.data?.Product
    },
    {
      field: "reports",
      headerName: "Reports",
      minWidth: 120,
      flex: 0.8,
      renderCell: (params) => {
        const reports = params.row?.reports || [];
        console.log(params, reports)
        return (
          <Box display="flex" gap={1} alignItems="center" height="100%">
            {reports.map((report, idx) => (
              <IconButton
                className="bg_danger"
                key={idx}
                color="error"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  window.open(report.pdf_url, "_blank");
                }}
                title={report.template_name || "View Report"}
              >
                <FaFilePdf size={20} />
              </IconButton>
            ))}
          </Box>
        );
      },
    },
    {
      field: "pdf_label",
      headerName: "PDF Label",
      minWidth: 110,
      flex: 0.6,
      renderCell: (params) => (
        <IconButton
          color="error"
          onClick={() => fetchPDF(params.row.id)}
          title="Open Sample Label PDF in new tab"
        >
          <FaFilePdf size={22} />
        </IconButton>
      ),
    },
    {
      field: "Product Type",
      headerName: "Product Type",
      minWidth: 200,
      flex: 1,
      renderCell: (params) => params.row?.data?.["Product Type"]
    },
    {
      field: "Batch No",
      headerName: "Batch No",
      minWidth: 200,
      flex: 1,
      renderCell: (params) => params.row?.data?.["Batch Number"]
    },
    {
      field: "Type Of Sample",
      headerName: "Type Of Sample",
      minWidth: 200,
      flex: 1,
      renderCell: (params) => params.row?.data?.["Type of Sample"] || params.row?.data?.["Type Of Sample"]
    },
    {
      field: "logged_by_name",
      headerName: "Logged By",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "is_followup",
      headerName: "Follow-up",
      minWidth: 100,
      flex: 1,
      valueGetter: (params) => params ? "Yes" : "No",
    },
    {
      field: "created_at",
      headerName: "Logged Date/Time",
      minWidth: 150,
      flex: 1,
      // valueGetter: (params) => params?.row?.loggedAt?.replace(" ", " : "),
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
              onClick={() => navigate("/sample-details/" + params?.row?.id)}
            >
              <FaEye />
            </IconButton>
          )}
          {canEdit && (
            <IconButton
              className="bg_primary"
              size="small"
              // disabled={params?.row?.status === "completed" || params?.row?.status === "initiated"}
              onClick={() => {
                navigate("/manage-samples/edit/" + params?.row?.id);
              }}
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
                  `sample-entries/${params?.row?.id}/`,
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
    { name: "Receive", value: "received" },
    { name: "Assign Analyst", value: "assign_analyst" },
    { name: "Cancel", value: "cancelled" },
    { name: "Reactivate", value: "reactivate" },
    { name: "Reject", value: "rejected" },
    { name: "Release", value: "release" },
    // { name: "Initiate", value: "initiated" },
    // { name: "In Progress", value: "in_progress" },
    // { name: "Completed", value: "completed" },
    { name: "Hold", value: "hold" },
    { name: "Un Hold", value: "unhold" },
  ];

  const handleActionClick = ({ action, analyst }) => {
    // For hold, release, rejected actions, show authorization modal
    const requiresAuth = ["hold", "release", "rejected"].includes(action);
    
    if (requiresAuth) {
      setPendingAction({ action, analyst });
      setShowAuthorizationModal(true);
    } else {
      handleAction({ action, analyst });
    }
  };

  const handleStatusUpdate = async ({ reason, password }) => {
    if (!pendingAction) return;
    
    const { action, analyst } = pendingAction;
    
    if (selectedIds.length === 0) {
      toast.error("Please select at least one sample.");
      throw new Error("No samples selected");
    }

    if (action === "assign_analyst" && !analyst) {
      toast.error("Please select an analyst.");
      throw new Error("No analyst selected");
    }

    setLoading(true);
    try {
      const payload = {
        ids: selectedIds,
        status: action,
        reason: reason,
        password: password,
      };

      if (action === "assign_analyst") {
        payload.analyst_id = analyst;
      }

      const response = await apiClient.post(`sample-entries/update_status/`, payload);

      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          throw new Error("Network error");
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
      toast.success("Status updated successfully");
      fetchData();
      fetchStats();
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
      throw error;
    } finally {
      setLoading(false);
      setPendingAction(null);
    }
  };

  const handleAction = async ({ action, analyst }) => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one sample.");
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

      const response = await apiClient.post(`sample-entries/update_status/`, payload);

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
      title: "Total Samples",
      value: Stats?.total_samples?.count || 0,
      percentage: -2,
    },
    {
      title: "Received Samples",
      value: Stats?.received?.count || 0,
      percentage: Stats?.received?.percentage || 0,
    },
    {
      title: "Completed Samples",
      value: Stats?.completed?.count || 0,
      percentage: Stats?.completed?.percentage || 0,
    },
    {
      title: "In Progress Samples",
      value: Stats?.in_progress?.count || 0,
      percentage: Stats?.in_progress?.percentage || 0,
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

  const fetchPDF = async (id) => {
    setLoading(true);
    try {
      const token = store?.getState()?.auth?.token;
      const response = await apiClient.axiosInstance.get(`samples/pdf/?sample_id=${id}&download=true`, {
        responseType: "blob",
        headers: {
          Authorization: `Token ${token}`,
        },
      });
      // if (!response.ok) {
      //   if (response?.problem === "NETWORK_ERROR") {
      //     toast.error("Please check your network connection");
      //     return;
      //   }
      //   const errorMessage = extractErrorMessage(response?.data);
      //   toast.error(errorMessage);
      //   return;
      // }

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");

    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div>
        <div className="flex justify-between flex-wrap py-3">
          <div>
            <div className="mb-2">
              <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
                Manages Samples
              </h1>
              {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
                Track sprint execution, backlog quality, and scope evolution.
              </p> */}
            </div>
          </div>
          <div className="flex justify-end items-center gap-4">
            <SearchInput onChange={(val) => setSearch(val)} />
            <PermissionGate module="app_dynamicformentry" action="update">
              <span>
                <ActionDropdown actions={actions} onSelect={handleActionClick} />
              </span>
            </PermissionGate>

            <PermissionGate module="app_dynamicformentry" action="view">
              <button
                className="btn btn_primary my-2"
                onClick={() => {
                  if (selectedIds.length === 0) {
                    toast.error("Please select a sample to print Report.");
                    return;
                  }
                  else if (selectedIds.length > 1) {
                    toast.error("Please select only one sample to print Report.");
                    return;
                  } else {
                    setShowTemplateModal(true);
                  }
                }}
              >
                Print Report
              </button>
            </PermissionGate>
            <PermissionGate module="app_dynamicformentry" action="view">
              <button
                className="btn btn_success my-2"
                onClick={() => {
                  if (selectedIds.length === 0) {
                    toast.error("Please select a sample to print Label.");
                    return;
                  }
                  else if (selectedIds.length > 1) {
                    toast.error("Please select only one sample to print Label.");
                    return;
                  } else {
                    fetchPDF(selectedIds[0]);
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
      </div>
      {show && (
        <SampleFormsModal
          show={show}
          onHide={() => {
            setSelectedItem(null);
            setShow(false);
          }}
          modalMode={modalMode}
          fetchData={fetchData}
          data={selectedItem}
        />
      )}
      {
        showTemplateModal && (
          <SelectTemplateModal
            show={showTemplateModal}
            onHide={() => {
              setShowTemplateModal(false);
            }}
            sampleId={Number(selectedIds)}
            mode="sample"
          />
        )
      }
      {
        showAuthorizationModal && (
          <AuthorizationModal
            show={showAuthorizationModal}
            onHide={() => {
              setShowAuthorizationModal(false);
              setPendingAction(null);
            }}
            onConfirm={handleStatusUpdate}
          />
        )
      }
    </>
  );
};

export default ManageSamples;
