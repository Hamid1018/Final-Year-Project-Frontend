import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box } from "@mui/material";
import { FaEdit } from "react-icons/fa";
import { FaArrowTrendUp } from "react-icons/fa6";
import { DeleteOutline } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, handleDelete } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import useDebouncedSearch from "../../modules/DelayedSearch";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";

const Customers = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_customer");
  
  // Redirect if user doesn't have view permission
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }
  
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [Stats, setStats] = useState({});
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const { searchValue, delayedSearch, handleSearchChange } = useDebouncedSearch();
  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`customer/?search=${encodeURIComponent(delayedSearch)}&page=${page}&page_size=${page_size}`);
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
      const response = await apiClient.get(`customer/stats/`);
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
  }, [delayedSearch, paginationModel]);

  useEffect(() => {
    // Reset to first page when search changes
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [delayedSearch]);

  const columns = [
    { field: "name", headerName: "Name", minWidth: 150, flex: 1 },
    { field: "email", headerName: "Email", minWidth: 150, flex: 1 },
    { field: "mobile", headerName: "Mobile", minWidth: 150, flex: 1 },
    { field: "company_name", headerName: "Company Name", minWidth: 150, flex: 1 },
    { field: "country", headerName: "Country", minWidth: 150, flex: 1 },
    { field: "city", headerName: "City", minWidth: 150, flex: 1 },
    { field: "address", headerName: "Address", minWidth: 150, flex: 1 },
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
              onClick={() => navigate(`/customers/${params?.row?.id}/edit`, { state: { item: params.row } })}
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
                  `customer/${params?.row?.id}/`,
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
  const stats = [
    {
      title: "Total Customers",
      value: Stats?.total_customers?.count || 0,
      percentage: -2,
    },
    {
      title: "Total Companies",
      value: Stats?.total_companies?.count || 0,
      percentage: Stats?.total_companies?.percentage || 0,
    },
    {
      title: "Customers with Cities",
      value: Stats?.customers_with_city?.count || 0,
      percentage: Stats?.customers_with_city?.percentage || 0,
    },
    {
      title: "Customers with Description",
      value: Stats?.customers_with_description?.count || 0,
      percentage: Stats?.customers_with_description?.percentage || 0,
    },
  ];

  return (
    <>
      <div>
        <div className="flex justify-between flex-wrap py-3">
          <div>
            <div className="mb-2">
              <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
                All Customers
              </h1>
              {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
                <span className="text-[#3551B6]">Goal: </span>
                Track sprint execution, backlog quality, and scope evolution.
              </p> */}
            </div>
          </div>
          <SearchInput
          onChange={handleSearchChange}  // Now correctly passes the function
          placeholder="Search customers..."
        />
          <PermissionGate module="app_customer" action="create">
            <button
              className="btn btn_primary my-2"
              onClick={() => navigate(`/customers/new`)}
            >
              Add New Customers
            </button>
          </PermissionGate>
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
          </>
  );
};

export default Customers;
