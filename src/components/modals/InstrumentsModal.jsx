import React, { useEffect, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  MenuItem,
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

const InstrumentsModal = ({
  show,
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  // History fields are managed via Formik values now

  const typeOptions = [
    { label: "Calibration", value: "Calibration" },
    { label: "Prevention", value: "Prevention" },
  ];

  const statusOptions = [
    { label: "In Service", value: "in_service" },
    { label: "Out of Service", value: "out_of_service" },
  ];

  const [loading, setLoading] = useState(false);
  const [userGroups, setUserGroups] = useState([]);

  const fetchUserGroups = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`user-groups/?all=true`);
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      setUserGroups(response.data);
    } catch (error) {
      toast.error(error?.message || "Failed to fetch user groups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserGroups();
  }, []);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    user_groups_ids: Yup.array()
      .of(Yup.number())
      .min(1, "Select at least one user group")
      .required("User groups are required"),
    manufacturer: Yup.string().nullable(),
    vendor: Yup.string().required("Vendor is required"),
    serial_no: Yup.string().nullable(),
    model_no: Yup.string().nullable(),
    description: Yup.string().nullable(),
    calibration_period: Yup.number()
      .typeError("Calibration period must be a number")
      .integer("Must be an integer")
      .min(0, "Cannot be negative")
      .nullable(),
    next_calibration_date: Yup.string().nullable(),
    status: Yup.string().oneOf(["in_service", "out_of_service"]).nullable(),
    prevention_period: Yup.number()
      .typeError("Prevention period must be a number")
      .integer("Must be an integer")
      .min(0, "Cannot be negative")
      .nullable(),
    next_prevention_date: Yup.string().nullable(),
    history: Yup.array()
      .of(
        Yup.object().shape({
          action_type: Yup.string().required("Type is required"),
          start_date: Yup.string().required("Start date is required"),
        })
      )
      .nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      user_groups_ids: Array.isArray(data?.user_groups_ids)
        ? data.user_groups_ids
        : [],
      manufacturer: data?.manufacturer || "",
      vendor: data?.vendor || "",
      status: data?.status || "in_service",
      serial_no: data?.serial_no || "",
      model_no: data?.model_no || "",
      description: data?.description || "",
      calibration_period: data?.calibration_period ?? "",
      next_calibration_date: data?.next_calibration_date || "",
      prevention_period: data?.prevention_period ?? "",
      next_prevention_date: data?.next_prevention_date || "",
      history: (data?.history || []).map((h) => ({
        action_type: h.action_type || "",
        start_date: h.start_date || "",
      })),
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      try {
        setSubmitting(true);

        const payload = {
          ...values,
          calibration_period:
            values.calibration_period === "" ||
            values.calibration_period === null
              ? null
              : Number(values.calibration_period),
          prevention_period:
            values.prevention_period === "" || values.prevention_period === null
              ? null
              : Number(values.prevention_period),
          history: (values.history || []).filter(
            (h) => h.action_type && h.start_date
          ),
        };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("instruments/", payload);
        } else {
          response = await apiClient.patch(`instruments/${data?.id}/`, payload);
        }

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          const backendErrors = response.data;
          if (backendErrors && typeof backendErrors === "object") {
            Object.keys(backendErrors).forEach((key) => {
              const errorMessage = Array.isArray(backendErrors[key])
                ? backendErrors[key].join(" ")
                : backendErrors[key];
              setFieldError(key, errorMessage);
            });
          }
          const errorMessage = extractErrorMessage(response?.data);
          toast.error(errorMessage);
          return;
        }

        toast.success(
          `Instrument ${modalMode === "add" ? "added" : "updated"} successfully`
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

  const handleAddHistory = () => {
    const arr = Array.isArray(formik.values.history)
      ? formik.values.history
      : [];
    formik.setFieldValue("history", [
      ...arr,
      { action_type: "", start_date: "" },
    ]);
  };

  const handleRemoveHistory = (index) => {
    const arr = Array.isArray(formik.values.history)
      ? [...formik.values.history]
      : [];
    arr.splice(index, 1);
    formik.setFieldValue("history", arr);
  };
  console.log(formik);
  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[700px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {(loading) && <LoadingOverlay />}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add Instrument" : "Edit Instrument"}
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
            {/* Row 1 */}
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

            <Autocomplete
              className="sm:col-span-1 col-span-2"
              multiple
              options={userGroups.map((ug) => ({ label: ug.name, value: ug.id }))}
              fullWidth
              value={userGroups
                .map((ug) => ({ label: ug.name, value: ug.id }))
                .filter((opt) => (formik.values.user_groups_ids || []).includes(opt.value))}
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
                    formik.touched.user_groups_ids && formik.errors.user_groups_ids
                  }
                />
              )}
            />

            {/* Row 2 */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="manufacturer"
              label="Manufacturer"
              variant="outlined"
              fullWidth
              value={formik.values.manufacturer}
              onChange={formik.handleChange}
              error={
                formik.touched.manufacturer &&
                Boolean(formik.errors.manufacturer)
              }
              helperText={
                formik.touched.manufacturer && formik.errors.manufacturer
              }
            />
            <TextField
              className="sm:col-span-1 col-span-2"
              name="vendor"
              label="Vendor"
              variant="outlined"
              fullWidth
              value={formik.values.vendor}
              onChange={formik.handleChange}
              error={formik.touched.vendor && Boolean(formik.errors.vendor)}
              helperText={formik.touched.vendor && formik.errors.vendor}
            />
            <TextField
              select
              className="sm:col-span-1 col-span-2"
              name="status"
              label="Instrument Status"
              variant="outlined"
              fullWidth
              value={formik.values.status}
              onChange={formik.handleChange}
              error={formik.touched.status && Boolean(formik.errors.status)}
              helperText={formik.touched.status && formik.errors.status}
            >
              {statusOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {/* Row 3 */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="serial_no"
              label="Serial No"
              variant="outlined"
              fullWidth
              value={formik.values.serial_no}
              onChange={formik.handleChange}
              error={
                formik.touched.serial_no && Boolean(formik.errors.serial_no)
              }
              helperText={formik.touched.serial_no && formik.errors.serial_no}
            />
            <TextField
              className="sm:col-span-1 col-span-2"
              name="model_no"
              label="Model No"
              variant="outlined"
              fullWidth
              value={formik.values.model_no}
              onChange={formik.handleChange}
              error={formik.touched.model_no && Boolean(formik.errors.model_no)}
              helperText={formik.touched.model_no && formik.errors.model_no}
            />

            {/* Description */}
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
              error={
                formik.touched.description && Boolean(formik.errors.description)
              }
              helperText={
                formik.touched.description && formik.errors.description
              }
            />

            {/* Row 4 */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="calibration_period"
              label="Calibration Period"
              type="number"
              variant="outlined"
              fullWidth
              value={formik.values.calibration_period}
              onChange={formik.handleChange}
              error={
                formik.touched.calibration_period &&
                Boolean(formik.errors.calibration_period)
              }
              helperText={
                formik.touched.calibration_period &&
                formik.errors.calibration_period
                ? formik.errors.calibration_period
                  : "The Calibration period is calculated in days."
              }
            />
            <TextField
              className="sm:col-span-1 col-span-2"
              name="next_calibration_date"
              label="Next Calibration Date"
              type="date"
              InputLabelProps={{ shrink: true }}
              variant="outlined"
              fullWidth
              disabled
              value={formik.values.next_calibration_date}
              onChange={formik.handleChange}
              error={
                formik.touched.next_calibration_date &&
                Boolean(formik.errors.next_calibration_date)
              }
              helperText={
                formik.touched.next_calibration_date &&
                formik.errors.next_calibration_date
              }
            />

            {/* Row 5 */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="prevention_period"
              label="Prevention Period"
              type="number"
              variant="outlined"
              fullWidth
              value={formik.values.prevention_period}
              onChange={formik.handleChange}
              error={
                formik.touched.prevention_period &&
                Boolean(formik.errors.prevention_period)
              }
              helperText={
                formik.touched.prevention_period &&
                formik.errors.prevention_period
                  ? formik.errors.prevention_period
                  : "The Prevention period is calculated in days."
              }
            />
            <TextField
              className="sm:col-span-1 col-span-2"
              name="next_prevention_date"
              label="Next Prevention Maintenance Date"
              type="date"
              InputLabelProps={{ shrink: true }}
              variant="outlined"
              fullWidth
              disabled
              value={formik.values.next_prevention_date}
              onChange={formik.handleChange}
              error={
                formik.touched.next_prevention_date &&
                Boolean(formik.errors.next_prevention_date)
              }
              helperText={
                formik.touched.next_prevention_date &&
                formik.errors.next_prevention_date
              }
            />

            <h4 className="text_primary text-xl col-span-2">
              Instrument History
            </h4>
            <div className="col-span-2">
              {formik.values.history?.map((item, index) => (
                <div key={index} className="grid gap-4 border p-4 rounded mb-3">
                  <TextField
                    select
                    label="Type"
                    variant="outlined"
                    fullWidth
                    value={item.action_type}
                    onChange={(e) =>
                      formik.setFieldValue(
                        `history[${index}].action_type`,
                        e.target.value
                      )
                    }
                  >
                    {typeOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    label="Start Date"
                    variant="outlined"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    fullWidth
                    value={item.start_date}
                    onChange={(e) =>
                      formik.setFieldValue(
                        `history[${index}].start_date`,
                        e.target.value
                      )
                    }
                  />

                  <Button
                    onClick={() => handleRemoveHistory(index)}
                    variant="outlined"
                    color="error"
                    startIcon={<FaTrash />}
                  >
                    Remove
                  </Button>
                </div>
              ))}

              {/* Add Button */}
              <Button
                onClick={handleAddHistory}
                variant="outlined"
                startIcon={<FaPlus />}
                color="primary"
              >
                Add Instrument History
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

export default InstrumentsModal;
