import React, { useEffect, useState } from "react";
import { FaFilePdf, FaEye, FaDownload } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate, handleDelete } from "../../modules/helpers";
import { IconButton, Box } from "@mui/material";
import { DeleteOutline } from "@mui/icons-material";
import { PiFileHtmlBold } from "react-icons/pi";
import LoadingOverlay from "../../mui/LoadingOverlay";
import usePermission from "../../hooks/usePermission";
import { Navigate } from "react-router-dom";
import TableMui from "../../mui/TableMui";
import SearchInput from "../../components/SearchInput";
import PermissionGate from "../../components/PermissionGate";

const Reports = () => {
  const navigate = useNavigate();
  const { canView, canDelete } = usePermission("app_dynamicformentry");

  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [generatedReports, setGeneratedReports] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [search, setSearch] = useState("");
  const [generatedSearch, setGeneratedSearch] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`report-templates/?search=${encodeURIComponent(search)}`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setData(response?.data);
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const fetchGeneratedReports = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(
        `generated-reports/?search=${encodeURIComponent(generatedSearch)}&page=${page}&page_size=${page_size}`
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

      const payload = response?.data  || {};
      setGeneratedReports(payload.results || payload || []);
      setRowCount(Number(payload.total_records || payload.count || 0));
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
  }, [search]);

  useEffect(() => {
    fetchGeneratedReports();
  }, [generatedSearch, paginationModel]);

  useEffect(() => {
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [generatedSearch]);

  const handleViewReport = (report) => {
    const pdfUrl = report.pdf_url;
    window.open(pdfUrl, "_blank");
  };

  const columns = [
    { field: "id", headerName: "ID", minWidth: 80, flex: 0 },
    { field: "sample_text_id", headerName: "Sample ID", minWidth: 150, flex: 1 },
    { field: "template_name", headerName: "Report Template", minWidth: 200, flex: 1 },
    { 
      field: "created_at", 
      headerName: "Generated At", 
      minWidth: 180, 
      flex: 1,
      valueGetter: (params) => formatDate(params.created_at, "MMM DD, YYYY hh:mma")
    },
    {
      field: "actions",
      headerName: "Actions",
      minWidth: 200,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton
            className="bg_primary"
            size="small"
            onClick={() => handleViewReport(params.row)}
            title="View Report"
          >
            <FaEye />
          </IconButton>
        </Box>
      ),
    },
  ];

  return (
    <div>
      {loading && <LoadingOverlay/>}
      <div className="flex justify-between flex-wrap py-3">
        <div>
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
              Report
            </h1>
          </div>
        </div>
        <div className="flex justify-end items-center gap-4">
          <SearchInput onChange={(val) => setSearch(val)} placeholder="Search reports..." />
          <PermissionGate module="app_dynamicformentry" action="create">
            <button
              className="btn btn_primary my-2"
              onClick={() => navigate("/report-builder")}
            >
              Add New Report
            </button>
          </PermissionGate>
        </div>
      </div>

      {data.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {data.map((report, i) => (
            <div
              key={i}
              className="border border-[var(--border-color)] bg-white rounded-2xl shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-all duration-300"
            >
              <div className="flex items-center gap-3 mb-3">
                <PiFileHtmlBold className="text_success text-3xl" />
                <div className="flex-grow-1">
                  <h2 className="text-lg font-semibold">{report?.name}</h2>
                  <p className="text-sm text-gray-500">
                    Date: {formatDate(report?.created_at)}
                  </p>
                </div>
                <IconButton
                  className="bg_danger"
                  size="small"
                  onClick={() =>
                    handleDelete(
                      `report-templates/${report?.id}/`,
                      fetchData,
                      setLoading
                    )
                  }
                >
                  <DeleteOutline />
                </IconButton>
              </div>

              <div className="flex justify-between items-center mt-4">
                <button
                  className="btn_outline_primary flex items-center gap-2"
                  onClick={() => navigate(`/report-builder/view`, { state: { report: report } })}
                >
                  <FaEye /> View
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500 text-center mt-10">
          No report templates available yet.
        </p>
      )}

      {/* Generated Reports Table */}
      <div className="mt-8">
        <div className="flex justify-between items-center py-3">
          <h2 className="font-tt-chocolates font-semibold text-xl">
            Generated Reports
          </h2>
          <SearchInput
            onChange={(val) => setGeneratedSearch(val)}
            placeholder="Search generated reports..."
          />
        </div>

        <div className="flex justify-end py-2 text-sm text-gray-600">
          Total records: {rowCount}
        </div>

        <TableMui
          loading={loading}
          rows={generatedReports}
          columns={columns}
          rowCount={rowCount}
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          paginationMode="server"
        />
      </div>
    </div>
  );
};

export default Reports;
