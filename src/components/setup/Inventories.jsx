import React, { useEffect, useState } from "react";
import TableMui from "../../mui/TableMui";
import { IconButton, Box, Typography } from "@mui/material";
import { FaEdit, FaMinusCircle } from "react-icons/fa";
import { DeleteOutline } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, handleDelete } from "../../modules/helpers";
import SearchInput from "../../components/SearchInput";
import { RxCross1 } from "react-icons/rx";
import { CircularProgress, TextField, Button } from "@mui/material";

const Inventories = () => {
  const navigate = useNavigate();
  const { canView, canCreate, canEdit, canDelete, check } = usePermission("app_inventory");

  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [rowCount, setRowCount] = useState(0);
  const [search, setSearch] = useState("");
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [consumeModalOpen, setConsumeModalOpen] = useState(false);
  const [selectedInventory, setSelectedInventory] = useState(null);
  const [inventoryStocks, setInventoryStocks] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [consuming, setConsuming] = useState(false);
  const [consumeForm, setConsumeForm] = useState({ quantity: "", notes: "" });
  const [consumeErrors, setConsumeErrors] = useState({});
  const fetchData = async () => {
    setLoading(true);
    try {
      const page = paginationModel.page + 1;
      const page_size = paginationModel.pageSize;
      const response = await apiClient.get(`inventory/?search=${encodeURIComponent(search)}&page=${page}&page_size=${page_size}`);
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

  const handleConsumeClick = async (inventory) => {
    setSelectedInventory(inventory);
    setInventoryStocks(inventory.stocks || []);
    setConsumeModalOpen(true);
    setSelectedStock(null);
    setConsumeForm({ quantity: "", notes: "" });
    setConsumeErrors({});
  };

  const handleStockSelect = (stock) => {
    setSelectedStock(stock);
    setConsumeForm({ quantity: "", notes: "" });
    setConsumeErrors({});
  };

  const handleConsumeSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!consumeForm.quantity || consumeForm.quantity <= 0) {
      errors.quantity = "Quantity must be greater than 0";
    }
    if (!consumeForm.notes || consumeForm.notes.trim() === "") {
      errors.notes = "Notes are required";
    }
    if (Object.keys(errors).length > 0) {
      setConsumeErrors(errors);
      return;
    }

    setConsuming(true);
    try {
      const payload = {
        stock_id: selectedStock?.id,
        quantity: Number(consumeForm.quantity),
        notes: consumeForm.notes,
      };

      const response = await apiClient.post(
        `inventory/${selectedInventory?.id}/consume/`,
        payload
      );

      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          throw new Error("Network error");
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }

      toast.success("Stock consumed successfully");
      setConsumeModalOpen(false);
      fetchData();
    } catch (error) {
      console.log(error);
    } finally {
      setConsuming(false);
    }
  };

  const columns = [
    { field: "name", headerName: "Name", minWidth: 150, flex: 1 },
    { field: "type", headerName: "Type", minWidth: 150, flex: 1 },
    {
      field: "user_groups",
      headerName: "User Groups",
      minWidth: 150,
      flex: 1,
      valueGetter: (params) =>
        params?.map((group) => group.name).join(", ") || "N/A",
    },
    { field: "location", headerName: "Location", minWidth: 150, flex: 1 },
    { field: "unit_name", headerName: "Unit", minWidth: 150, flex: 1 },
    {
      field: "total_quantity",
      headerName: "Total Quantity",
      minWidth: 150,
      flex: 1,
    },
    { field: "supplier_name", headerName: "Supplier Name", minWidth: 150, flex: 2 },
    { field: "batch_no", headerName: "Batch No", minWidth: 150, flex: 2 },
    { field: "description", headerName: "Description", minWidth: 150, flex: 2 },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 250,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1}>
          {canEdit && (
            <IconButton
              className="bg_primary"
              size="small"
              onClick={() => navigate(`/resources/inventories/${params?.row?.id}/edit`, { state: { item: params.row } })}
            >
              <FaEdit />
            </IconButton>
          )}
          <PermissionGate module="app_inventory" action="consume_stock">
            <IconButton
              className="bg_success"
              size="small"
              onClick={() => handleConsumeClick(params?.row)}
            >
              <FaMinusCircle />
            </IconButton>
          </PermissionGate>
          {canDelete && (
            <IconButton
              className="bg_danger"
              size="small"
              onClick={() =>
                handleDelete(
                  `inventory/${params?.row?.id}/`,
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

  return (
    <>
      <div>
        <div className="flex justify-between py-3">
          <SearchInput onChange={(val) => setSearch(val)} />
          <PermissionGate module="app_inventory" action="create">
            <button
              className="btn btn_primary"
              onClick={() => navigate(`/resources/inventories/new`)}
            >
              Add Inventory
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

      {/* Consume Stock Modal */}
      {consumeModalOpen && (
        <div
          className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
          onClick={() => {
            setConsumeModalOpen(false);
            setSelectedInventory(null);
            setSelectedStock(null);
          }}
        >
          <div
            className="bg-white rounded-lg shadow-lg w-full max-w-[700px] min-w-[300px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
              <Typography variant="h5" className="text-white">
                Consume Stock
              </Typography>
              <RxCross1
                className="text-2xl cursor-pointer text-white"
                onClick={() => {
                  setConsumeModalOpen(false);
                  setSelectedInventory(null);
                  setSelectedStock(null);
                }}
              />
            </div>

            <Box className="p-6 max-h-[calc(100vh-200px)] overflow-auto">
              {/* Inventory Info */}
              {selectedInventory && (
                <Box className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <Typography variant="body2" className="text-gray-700 font-semibold">
                    {selectedInventory.name}
                  </Typography>
                  <Typography variant="body2" className="text-gray-600">
                    <strong>Batch No:</strong> {selectedInventory.batch_no || "N/A"}
                  </Typography>
                </Box>
              )}

              {/* Stock Selection */}
              {!selectedStock ? (
                <div>
                  <Typography variant="body1" className="mb-3 font-semibold">
                    Select Stock
                  </Typography>
                  <div className="max-h-[300px] overflow-auto space-y-2">
                    {inventoryStocks.length === 0 ? (
                      <Typography className="text-gray-500 text-center py-4">
                        No stocks available for this inventory
                      </Typography>
                    ) : (
                      inventoryStocks.map((stock, index) => (
                        <Box
                          key={stock.id || index}
                          className="border rounded-lg p-3 cursor-pointer hover:bg-blue-50 transition-colors"
                          onClick={() => handleStockSelect(stock)}
                        >
                          <Typography variant="body2" className="font-semibold">
                            Stock #{index + 1}
                          </Typography>
                          <Typography variant="body2" className="text-gray-600">
                            <strong>Stock Date:</strong> {stock.stock_date || "N/A"}
                          </Typography>
                          <Typography variant="body2" className="text-gray-600">
                            <strong>Expiration Date:</strong> {stock.expiration_date || "N/A"}
                          </Typography>
                          <Typography variant="body2" className="text-gray-600">
                            <strong>Quantity:</strong> {stock.quantity || 0}
                          </Typography>
                          {stock.batch_no && (
                            <Typography variant="body2" className="text-gray-600">
                              <strong>Batch No:</strong> {stock.batch_no}
                            </Typography>
                          )}
                        </Box>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                /* Consume Form */
                <Box component="form" onSubmit={handleConsumeSubmit} noValidate>
                  <Box className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <Typography variant="body2" className="text-gray-700">
                      <strong>Selected Stock:</strong>
                    </Typography>
                    <Typography variant="body2" className="text-gray-600">
                      <strong>Stock Date:</strong> {selectedStock.stock_date || "N/A"}
                    </Typography>
                    <Typography variant="body2" className="text-gray-600">
                      <strong>Expiration Date:</strong> {selectedStock.expiration_date || "N/A"}
                    </Typography>
                    <Typography variant="body2" className="text-gray-600">
                      <strong>Available Quantity:</strong> {selectedStock.quantity || 0}
                    </Typography>
                    {selectedStock.batch_no && (
                      <Typography variant="body2" className="text-gray-600">
                        <strong>Batch No:</strong> {selectedStock.batch_no}
                      </Typography>
                    )}
                  </Box>

                  <div className="space-y-4">
                    <TextField
                      name="quantity"
                      label="Quantity"
                      type="number"
                      variant="outlined"
                      fullWidth
                      value={consumeForm.quantity}
                      onChange={(e) => {
                        setConsumeForm((prev) => ({ ...prev, quantity: e.target.value }));
                        if (consumeErrors.quantity) {
                          setConsumeErrors((prev) => ({ ...prev, quantity: "" }));
                        }
                      }}
                      error={Boolean(consumeErrors.quantity)}
                      helperText={consumeErrors.quantity}
                      inputProps={{ min: 0.01, step: "any" }}
                    />
<hr className="mt-3" />
                    <TextField
                      name="notes"
                      label="Notes"
                      variant="outlined"
                      fullWidth
                      multiline
                      rows={3}
                      value={consumeForm.notes}
                      onChange={(e) => {
                        setConsumeForm((prev) => ({ ...prev, notes: e.target.value }));
                        if (consumeErrors.notes) {
                          setConsumeErrors((prev) => ({ ...prev, notes: "" }));
                        }
                      }}
                      error={Boolean(consumeErrors.notes)}
                      helperText={consumeErrors.notes}
                      placeholder="Describe how this stock was used..."
                    />
                  </div>

                  <Box mt={3} className="flex justify-end gap-3">
                    <button
                      className="btn_outline_primary"
                      type="button"
                      onClick={() => setSelectedStock(null)}
                      disabled={consuming}
                    >
                      Back
                    </button>
                    <button
                      className="btn_outline_primary"
                      type="button"
                      onClick={() => {
                        setConsumeModalOpen(false);
                        setSelectedInventory(null);
                        setSelectedStock(null);
                      }}
                      disabled={consuming}
                    >
                      Cancel
                    </button>
                    <button
                      className="btn_primary"
                      type="submit"
                      disabled={consuming}
                    >
                      {consuming ? (
                        <CircularProgress color="white" size={24} />
                      ) : (
                        "Consume"
                      )}
                    </button>
                  </Box>
                </Box>
              )}
            </Box>
          </div>
        </div>
      )}
    </>
  );
};

export default Inventories;
