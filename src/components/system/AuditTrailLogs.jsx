import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box } from "@mui/material";
import { FaEye } from "react-icons/fa";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import SearchInput from "../../components/SearchInput";
import AuditLogDetailModal from "../modals/AuditLogDetailModal";

const AuditTrailLogs = () => {
  const [loading, setLoading] = useState(false);
  const [CSVLoading, setCSVLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [search, setSearch] = useState("");
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [showDetail, setShowDetail] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`activities/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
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

  useEffect(() => {
    // Reset to first page when search changes
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [search]);
  const ExportCSV = async () => {
    setCSVLoading(true);
    try {
      const response = await apiClient.get(
        `activities/export-csv/`,
        {},
        { responseType: "blob" }
      );
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        setCSVLoading(false);
        return;
      }
      const blob = new Blob([response?.data], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "audit-logs.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Audit logs exported successfully!");
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setCSVLoading(false);
    }
  };

  const columns = [
    { field: "id", headerName: "ID", minWidth: 150, flex: 1 },
    { field: "user_name", headerName: "User Name", minWidth: 150, flex: 1 },
    {
      field: "created_at",
      headerName: "Activity Date",
      minWidth: 150,
      flex: 1,
    },
    // { field: "screen", headerName: "Screen", minWidth: 150, flex: 1 },
    { field: "action", headerName: "Activity", minWidth: 150, flex: 1 },
    // { field: "recordName", headerName: "Record Name", minWidth: 150, flex: 1 },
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
          <IconButton
            className="bg_success"
            size="small"
            onClick={() => {
              setSelectedLog(params?.row);
              setShowDetail(true);
            }}
          >
            <FaEye />
          </IconButton>
          
        </Box>
      ),
    },
  ];

  return (
    <>
      {CSVLoading && <LoadingOverlay />}
      <div>
        <div className="flex justify-between py-3">
          <SearchInput onChange={(val) => setSearch(val)} />
          <button className="btn btn_primary" onClick={() => ExportCSV()}>
            Export Logs
          </button>
        </div>
        <div className="flex justify-end py-2 text-sm text-gray-600">Total records: {rowCount}</div>
        <TableMui
          rows={data}
          columns={columns}
          loading={loading}
          rowCount={rowCount}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
        />
      </div>
      <AuditLogDetailModal
        show={showDetail}
        onHide={() => setShowDetail(false)}
        log={selectedLog}
      />
    </>
  );
};

export default AuditTrailLogs;
