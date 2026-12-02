import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, handleDelete } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";

const Units = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_unit");

  if (!canView) {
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
      const response = await apiClient.get(`units/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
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
  }, [search, paginationModel]);

  const columns = [
    { field: "name", headerName: "Name", minWidth: 150, flex: 1 },
    { field: "symbol", headerName: "Symbol", minWidth: 150, flex: 1 },
    { field: "user_group_names", headerName: "User Groups", minWidth: 150, flex: 1,
      valueGetter: (params) =>
        params?.map((group) => group).join(", ") || "N/A",
     },
    { field: "description", headerName: "Description", minWidth: 150, flex: 2 },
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
              onClick={() => navigate(`/setup/units/${params?.row?.id}/edit`, { state: { item: params.row } })}
            >
              <FaEdit />
            </IconButton>
          )}
          {canDelete && (
            <IconButton
              className="bg_danger"
              size="small"
              onClick={() => handleDelete(`units/${params?.row?.id}/`, fetchData, setLoading)}
            >
              <DeleteOutline />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];

  return (
    <>
      <div>
        <div className="flex justify-between py-3">
          <SearchInput onChange={(val) => setSearch(val)} />
          <PermissionGate module="app_unit" action="create">
            <button
              className="btn btn_primary"
              onClick={() => navigate(`/setup/units/new`)}
            >
              Add Unit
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
          </>
  );
};

export default Units;
