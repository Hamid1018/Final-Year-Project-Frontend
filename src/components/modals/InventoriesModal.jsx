import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  TextField,
  Typography,
  CircularProgress,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { FaPlus, FaTrash } from "react-icons/fa";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { extractErrorMessage } from "../../modules/helpers";
import { formatDate } from "../../modules/helpers";

const InventoriesModal = ({
  show,
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  const [loading, setLoading] = useState(false);
  const [userGroups, setUserGroups] = useState([]);
  const [units, setUnits] = useState([]);
  const [typeOptions, setTypeOptions] = useState([
    "Del Me",
  ]);
  const [locationOptions, setLocationOptions] = useState([
    "Local",
  ]);
  const unitOptions = [
    "area (mm2)",
    "C.C(c.c)",
    "Days (D)",
    "Degree Celsius (C)",
    "F.T.(F.T)",
    "GM/CC (GM/CC)",
    "Grams(GMS)",
    "Inch (in)",
    "Kilogram Per Cubic Meter (kg/m³)",
    "Liter (L)",
    "Millimeter (mm)",
    "N (N)",
    "Newton per Square Millimetre (N/mm²)",
    "PCF (PCF)",
    "Percent (%)",
  ];

 const fetchLookups = async () => {
  setLoading(true);
  try {
    const [userGroupsRes, unitsRes] = await Promise.all([
      apiClient.get("user-groups/?all=true"),
      apiClient.get("units/?all=true"),
    ]);

    // Handle user groups response
    if (!userGroupsRes.ok) {
      if (userGroupsRes?.problem === "NETWORK_ERROR") {
        toast.error("Please check your network connection");
      } else {
        toast.error(extractErrorMessage(userGroupsRes?.data));
      }
    } else {
      setUserGroups(Array.isArray(userGroupsRes?.data) ? userGroupsRes.data : []);
    }

    // Handle units response
    if (!unitsRes.ok) {
      if (unitsRes?.problem === "NETWORK_ERROR") {
        toast.error("Please check your network connection");
      } else {
        toast.error(extractErrorMessage(unitsRes?.data));
      }
    } else {
      setUnits(Array.isArray(unitsRes?.data) ? unitsRes.data : []);
    }

  } catch (error) {
    const errMsg = error?.message || "An unexpected error occurred. Please try again later.";
    console.log(errMsg);
    toast.error(errMsg);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  fetchLookups();
}, []);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    type: Yup.string().nullable(),
    user_groups_ids: Yup.array()
      .of(Yup.number())
      .min(1, "Select at least one user group")
      .required("User groups are required"),
    location: Yup.string().required("Location is required"),
    unit: Yup.string().nullable(),
    total_quantity: Yup.number()
      .typeError("Total quantity must be a number")
      .min(0, "Cannot be negative")
      .required("Total quantity is required"),
    description: Yup.string().nullable(),
    supplier_name: Yup.string().nullable(),
    batch_no: Yup.string().nullable(),
    stocks: Yup.array()
      .of(
        Yup.object().shape({
          stock_date: Yup.string().required("Stock date is required"),
          expiration_date: Yup.string().required("Expiration date is required"),
          notes: Yup.string().nullable(),
          batch_no: Yup.string().required("Batch no is required"),
          quantity: Yup.number()
            .typeError("Quantity must be a number")
            .min(1, "Quantity must be at least 1")
            .required("Quantity is required"),
        })
      )
      .nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      type: data?.type || "",
      user_groups_ids: Array.isArray(data?.user_groups_ids)
        ? data.user_groups_ids
        : [],
      location: data?.location || "",
      unit: data?.unit || "",
      total_quantity: data?.total_quantity || "",
      supplier_name: data?.supplier_name || "",
      batch_no: data?.batch_no || "",
      description: data?.description || "",
      stocks: data?.stocks || [],
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      try {
        setSubmitting(true);
        const payload = {
          ...values,
          total_quantity: Number(values.total_quantity),
          stocks: values.stocks.map((s) => ({
            ...s,
            quantity: Number(s.quantity),
          })),
        };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("inventory/", payload);
        } else {
          response = await apiClient.patch(`inventory/${data?.id}/`, payload);
        }

        if (!response.ok) {
          const backendErrors = response.data;
          if (backendErrors && typeof backendErrors === "object") {
            Object.keys(backendErrors).forEach((key) => {
              const errorMessage = Array.isArray(backendErrors[key])
                ? backendErrors[key].join(" ")
                : backendErrors[key];
              setFieldError(key, errorMessage);
            });
          }
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(
          `Inventory ${modalMode === "add" ? "added" : "updated"} successfully`
        );
        fetchData && fetchData();
        onHide && onHide();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleCustomOption = (value, setOptions) => {
    setOptions((prev) => {
      if (!prev.includes(value)) {
        return [...prev, value];
      }
      return prev;
    });
  };

  const handleAddStock = () => {
    const arr = Array.isArray(formik.values.stocks) ? formik.values.stocks : [];
    formik.setFieldValue("stocks", [
      ...arr,
      { stock_date: "", expiration_date: "", notes: "", quantity: "", batch_no: "" },
    ]);
  };

  const handleRemoveStock = (index) => {
    const arr = Array.isArray(formik.values.stocks)
      ? [...formik.values.stocks]
      : [];
    arr.splice(index, 1);
    formik.setFieldValue("stocks", arr);
  };

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[700px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add Inventory" : "Edit Inventory"}
          </Typography>
          <RxCross1
            className="text-2xl cursor-pointer text-white"
            onClick={() => onHide && onHide()}
          />
        </div>

        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="p-6"
        >
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            <TextField
              className="sm:col-span-1 col-span-2"
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />

            {/* Type dropdown with custom add */}
            <Autocomplete
              freeSolo
              options={typeOptions}
              value={formik.values.type}
              onInputChange={(e, value) => formik.setFieldValue("type", value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCustomOption(formik.values.type, setTypeOptions);
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Type"
                  variant="outlined"
                  fullWidth
                  error={formik.touched.type && Boolean(formik.errors.type)}
                  helperText={formik.touched.type && formik.errors.type}
                />
              )}
            />

            {/* User Group */}
            <Autocomplete
              className="sm:col-span-1 col-span-2"
              multiple
              options={userGroups.map((ug) => ({
                label: ug.name,
                value: ug.id,
              }))}
              fullWidth
              value={userGroups
                .map((ug) => ({ label: ug.name, value: ug.id }))
                .filter((opt) =>
                  (formik.values.user_groups_ids || []).includes(opt.value)
                )}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, values) =>
                formik.setFieldValue(
                  "user_groups_ids",
                  (values || []).map((v) => v.value)
                )
              }
              disabled={loading}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="User Groups"
                  variant="outlined"
                  fullWidth
                  error={
                    formik.touched.user_groups_ids &&
                    Boolean(formik.errors.user_groups_ids)
                  }
                  helperText={
                    formik.touched.user_groups_ids &&
                    formik.errors.user_groups_ids
                  }
                />
              )}
            />

            {/* Location dropdown with custom add */}
            <Autocomplete
              freeSolo
              options={locationOptions}
              value={formik.values.location}
              onInputChange={(e, value) =>
                formik.setFieldValue("location", value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCustomOption(
                    formik.values.location,
                    setLocationOptions
                  );
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Location"
                  variant="outlined"
                  fullWidth
                  error={
                    formik.touched.location && Boolean(formik.errors.location)
                  }
                  helperText={formik.touched.location && formik.errors.location}
                />
              )}
            />

            {/* Unit */}
            <Autocomplete
              options={units}
              getOptionLabel={(option) => option.name || ""}
              value={units.find(unit => unit.id === formik.values.unit) || null}
              onChange={(e, value) => formik.setFieldValue("unit", value?.id || "")}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Unit"
                  variant="outlined"
                  fullWidth
                  error={formik.touched.unit && Boolean(formik.errors.unit)}
                  helperText={formik.touched.unit && formik.errors.unit}
                />
              )}
            />

            <TextField
              className="sm:col-span-1 col-span-2"
              name="total_quantity"
              label="Total Quantity"
              type="number"
              variant="outlined"
              fullWidth
              disabled={modalMode === "edit"} // Disable total quantity editing in edit mode, as it should be managed via stocks
              value={formik.values.total_quantity}
              onChange={formik.handleChange}
              error={
                formik.touched.total_quantity &&
                Boolean(formik.errors.total_quantity)
              }
              helperText={
                formik.touched.total_quantity && formik.errors.total_quantity
              }
            />

            <TextField
              className="sm:col-span-1 col-span-2"
              name="supplier_name"
              label="Supplier Name"
              variant="outlined"
              fullWidth
              value={formik.values.supplier_name}
              onChange={formik.handleChange}
              error={formik.touched.supplier_name && Boolean(formik.errors.supplier_name)}
              helperText={formik.touched.supplier_name && formik.errors.supplier_name}
            />

            <TextField
              className="sm:col-span-1 col-span-2"
              name="batch_no"
              label="Batch No"
              variant="outlined"
              placeholder="eg: BATCH-2026-01"
              fullWidth
              value={formik.values.batch_no}
              onChange={formik.handleChange}
              error={formik.touched.batch_no && Boolean(formik.errors.batch_no)}
              helperText={formik.touched.batch_no && formik.errors.batch_no}
            />

            <TextField
              className="col-span-2"
              name="description"
              label="Description"
              multiline
              rows={3}
              variant="outlined"
              fullWidth
              value={formik.values.description}
              onChange={formik.handleChange}
            />

            {/* Stock entries */}
            <h4 className="text_primary text-xl col-span-2">Stocks</h4>
            <div className="col-span-2 space-y-4">
              {formik.values.stocks.map((stock, index) => (
                <div key={index} className="grid grid-cols-2 gap-4 border p-4 rounded">
                  {/* Left Side - Stock Fields */}
                  <div className="flex flex-col gap-3">
                    <Typography variant="subtitle2" className="font-semibold mb-2">
                      Stock Details
                    </Typography>

                    {/* Stock Date */}
                    <TextField
                      label="Stock Date"
                      type="date"
                      InputLabelProps={{ shrink: true }}
                      value={stock.stock_date}
                      onChange={(e) =>
                        formik.setFieldValue(
                          `stocks[${index}].stock_date`,
                          e.target.value
                        )
                      }
                      onBlur={formik.handleBlur}
                      fullWidth
                      size="small"
                      error={
                        formik.touched.stocks?.[index]?.stock_date &&
                        Boolean(formik.errors.stocks?.[index]?.stock_date)
                      }
                      helperText={
                        formik.touched.stocks?.[index]?.stock_date &&
                        formik.errors.stocks?.[index]?.stock_date
                      }
                    />

                    {/* Batch No */}
                    <TextField
                      label="Batch No"
                      variant="outlined"
                      placeholder="BATCH-001"
                      value={stock.batch_no}
                      onChange={(e) =>
                        formik.setFieldValue(
                          `stocks[${index}].batch_no`,
                          e.target.value
                        )
                      }
                      onBlur={formik.handleBlur}
                      fullWidth
                      size="small"
                      error={
                        formik.touched.stocks?.[index]?.batch_no &&
                        Boolean(formik.errors.stocks?.[index]?.batch_no)
                      }
                      helperText={
                        formik.touched.stocks?.[index]?.batch_no &&
                        formik.errors.stocks?.[index]?.batch_no
                      }
                    />

                    {/* Expiration Date */}
                    <TextField
                      label="Expiration Date"
                      type="date"
                      InputLabelProps={{ shrink: true }}
                      value={stock.expiration_date}
                      onChange={(e) =>
                        formik.setFieldValue(
                          `stocks[${index}].expiration_date`,
                          e.target.value
                        )
                      }
                      onBlur={formik.handleBlur}
                      fullWidth
                      size="small"
                      error={
                        formik.touched.stocks?.[index]?.expiration_date &&
                        Boolean(formik.errors.stocks?.[index]?.expiration_date)
                      }
                      helperText={
                        formik.touched.stocks?.[index]?.expiration_date &&
                        formik.errors.stocks?.[index]?.expiration_date
                      }
                    />

                    {/* Notes */}
                    <TextField
                      label="Notes"
                      multiline
                      rows={3}
                      value={stock.notes}
                      onChange={(e) =>
                        formik.setFieldValue(
                          `stocks[${index}].notes`,
                          e.target.value
                        )
                      }
                      onBlur={formik.handleBlur}
                      fullWidth
                      size="small"
                      error={
                        formik.touched.stocks?.[index]?.notes &&
                        Boolean(formik.errors.stocks?.[index]?.notes)
                      }
                      helperText={
                        formik.touched.stocks?.[index]?.notes &&
                        formik.errors.stocks?.[index]?.notes
                      }
                    />

                    {/* Quantity */}
                    <TextField
                      label="Quantity"
                      type="number"
                      disabled={modalMode === "edit" && stock?.id}
                      value={stock.quantity}
                      onChange={(e) =>
                        formik.setFieldValue(
                          `stocks[${index}].quantity`,
                          e.target.value
                        )
                      }
                      onBlur={formik.handleBlur}
                      fullWidth
                      size="small"
                      error={
                        formik.touched.stocks?.[index]?.quantity &&
                        Boolean(formik.errors.stocks?.[index]?.quantity)
                      }
                      helperText={
                        formik.touched.stocks?.[index]?.quantity &&
                        formik.errors.stocks?.[index]?.quantity
                      }
                    />

                    {/* Remove Button */}
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<FaTrash />}
                      onClick={() => handleRemoveStock(index)}
                      size="small"
                    >
                      Remove
                    </Button>
                  </div>

                  {/* Right Side - Consumptions */}
                  <div className="border-l pl-4">
                    <Typography variant="subtitle2" className="font-semibold mb-2">
                      Consumptions
                    </Typography>
                    {stock?.consumptions && stock.consumptions.length > 0 ? (
                      <div className="max-h-[300px] overflow-auto space-y-2">
                        {stock.consumptions.map((consumption, cIndex) => (
                          <Box
                            key={consumption.id || cIndex}
                            className="bg-gray-50 rounded p-3 border"
                          >
                            <Typography variant="body2" className="font-semibold">
                              Consumption #{cIndex + 1}
                            </Typography>
                            <Typography variant="body2" className="text-gray-600">
                              <strong>Quantity:</strong> {consumption.consumed_quantity}
                            </Typography>
                            <Typography variant="body2" className="text-gray-600">
                              <strong>Notes:</strong> {consumption.notes || "N/A"}
                            </Typography>
                            <Typography variant="body2" className="text-gray-600">
                              <strong>Date:</strong> {formatDate(consumption.created_at, "MMM DD, YYYY hh:mma")}
                            </Typography>
                            <Typography variant="body2" className="text-gray-600">
                              <strong>Consumed By:</strong> {consumption.consumed_by_name || "N/A"}
                            </Typography>
                          </Box>
                        ))}
                      </div>
                    ) : (
                      <Typography className="text-gray-500 text-center py-4">
                        No consumptions yet
                      </Typography>
                    )}
                  </div>
                </div>
              ))}

              {/* Add Stock Button */}
              <Button
                variant="outlined"
                startIcon={<FaPlus />}
                onClick={handleAddStock}
              >
                Add Stock
              </Button>
            </div>
          </div>

          <Box mt={2} className="flex justify-end gap-3">
            <button
              className="btn_outline_primary"
              type="button"
              onClick={() => onHide && onHide()}
            >
              Cancel
            </button>
            <button
              className="btn_primary"
              type="submit"
              disabled={formik.isSubmitting}
            >
              {formik.isSubmitting ? (
                <CircularProgress color="white" size={24} />
              ) : (
                "Submit"
              )}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default InventoriesModal;
