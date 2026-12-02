import React, { useEffect, useState } from "react";
import { IconButton, Box } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import { toast } from "react-toastify";
import { extractErrorMessage, handleDelete } from "../../modules/helpers";
import apiClient from "../../api/apiClient";
import TableMui from "../../mui/TableMui";
import UserGroupsModal from "../modals/UserGroupsModal";
import SearchInput from "../../components/SearchInput";
import { useNavigate } from "react-router-dom";

const UserGroups = () => {
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [selectedItem, setSelectedItem] = useState(null);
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
      const response = await apiClient.get(`user-groups/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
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
    { field: "name", headerName: "Group Name", minWidth: 150, flex: 1 },
    {
      field: "names",
      headerName: "Assigned Users",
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
          <IconButton
            className="bg_primary"
            size="small"
            onClick={() => {
              setModalMode("edit");
              navigate(`/system/user-groups/${params?.row?.id}/edit`, { state: { item: params.row } });
            }}
          >
            <FaEdit />
          </IconButton>
          <IconButton
            className="bg_danger"
            size="small"
            onClick={() =>
              handleDelete(
                `user-groups/${params?.row?.id}/`,
                fetchData,
                setLoading
              )
            }
          >
            <DeleteOutline />
          </IconButton>
        </Box>
      ),
    },
  ];

  return (
    <>
      <div>
        <div className="flex justify-between py-3">
          <SearchInput onChange={(val) => setSearch(val)} />
          <button
            className="btn btn_primary"
            onClick={() => {
              setModalMode("add");
              navigate(`/system/user-groups/new`);
            }}
          >
            Add User Group
          </button>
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
      {show && (
        <UserGroupsModal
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

export default UserGroups;
