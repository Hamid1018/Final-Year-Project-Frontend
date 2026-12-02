import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { FaArrowTrendUp } from "react-icons/fa6";
import { DeleteOutline } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import {
  extractErrorMessage,
  handleDelete,
  statusStyles,
} from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import ManageUsersModal from "../../components/modals/ManageUsersModal";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";

const ManageUsers = ({ inTabMode = false }) => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_user");

  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [Stats, setStats] = useState({});
  const [search, setSearch] = useState("");
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [show, setShow] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1; // backend is 1-indexed
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`users/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      // Expecting { results, total_records }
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
      const response = await apiClient.get(`users/stats/`);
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

  useEffect(() => {
    // Reset to first page when search changes
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [search]);

  const columns = [
    { field: "name", headerName: "Full Name", minWidth: 150, flex: 1 },
    // { field: "username", headerName: "User Name", minWidth: 150, flex: 1 },
    {
      field: "roles",
      headerName: "Roles",
      minWidth: 150,
      flex: 1,
      renderCell: (params) => {
        return (params.row.roles || [])
          .map((role) => role.name)
          .join(", ");
      },
    },
    {
      field: "user_groups",
      headerName: "User Groups",
      minWidth: 150,
      flex: 1,
      renderCell: (params) => (params.value || []).join(", "),
    },
    // { field: "password", headerName: "Password",  minWidth: 150, flex: 1 },
    { field: "idle_time", headerName: "Idle Time", minWidth: 150, flex: 1 },
    {
      field: "dob",
      headerName: "Date Of Birth",
      minWidth: 150,
      flex: 1,
    },
    { field: "email", headerName: "Email", minWidth: 150, flex: 1 },
    { field: "phone_number", headerName: "Phone", minWidth: 150, flex: 1 },
    { field: "address", headerName: "Address", minWidth: 150, flex: 1 },
    {
      field: "is_active",
      headerName: "Status",
      minWidth: 150,
      flex: 1,
      renderCell: (params) => {

        const styles = statusStyles[params.row.is_active] || {
          borderColor: "text-gray-400",
          bg: "bg-gray-100",
        };
        return (
          <span
            className={`rounded-2xl py-1 px-3 border ${styles.borderColor} ${styles.bg}`}
          >
            {params.row.is_active ? "Active" : "Inactive"}
          </span>
        );
      },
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
          {canEdit && (
            <IconButton
              className="bg_primary"
              size="small"
              onClick={() => {
                if (inTabMode) {
                  navigate(`/system/users/${params?.row?.id}/edit`, { state: { item: params.row } });
                } else {
                  navigate(`/manage-users/${params?.row?.id}/edit`, { state: { item: params.row } });
                }
              }}
            >
              <FaEdit />
            </IconButton>
          )}
          {canDelete && (
            <IconButton
              className="bg_danger"
              size="small"
              onClick={() =>
                handleDelete(`users/${params?.row?.id}/`, fetchData, setLoading)
              }
            >
              <DeleteOutline />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];
  const stats = [
    {
      title: "Total Users",
      value: Stats?.total_users || 0,
      percentage: -2,
    },
    {
      title: "Active Users",
      value: Stats?.active_users?.count || 0,
      percentage: Stats?.active_users?.percentage || 0,
    },
    {
      title: "Inactive Users",
      value: Stats?.inactive_users?.count || 0,
      percentage: Stats?.inactive_users?.percentage || 0,
    },
    {
      title: "Users created this month",
      value: Stats?.users_created_this_month?.count || 0,
      percentage: Stats?.users_created_this_month?.percentage || 0,
    },
  ];

  return (
    <>
      <div>
        <div className="flex justify-between flex-wrap py-3">
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
              All Users
            </h1>
            {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
              <span className="text-[#3551B6]">Goal: </span>
              Track sprint execution, backlog quality, and scope evolution.
            </p> */}
          </div>
          <SearchInput onChange={(val) => setSearch(val)} />
          {canCreate && (
            <button
              className="btn btn_primary my-2"
              onClick={() => {
                if (inTabMode) {
                  setModalMode("add");
                  navigate(`/system/users/new`);
                } else {
                  navigate(`/manage-users/new`);
                }
              }}
            >
              Add New User
            </button>
          )}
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
      {show && (
        <ManageUsersModal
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
    </>
  );
};

export default ManageUsers;
