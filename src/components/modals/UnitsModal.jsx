import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  CircularProgress,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

const UnitsModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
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
    symbol: Yup.string().required("Symbol is required"),
    user_groups: Yup.array()
          .of(Yup.number())
          .min(1, "Select at least one user group")
          .required("User groups are required"),
    description: Yup.string().nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      symbol: data?.symbol || "",
      user_groups: data?.user_groups || "",
      description: data?.description || "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        let response;
        if (modalMode === "add") {
          response = await apiClient.post("units/", values);
        } else {
          response = await apiClient.patch(`units/${data?.id}/`, values);
        }

        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(
          `Unit ${modalMode === "add" ? "added" : "updated"} successfully`
        );
        fetchData();
        onHide();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  if (!show) return null;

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

        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add New Unit" : "Edit Unit"}
          </Typography>
          <RxCross1
            className="text-2xl cursor-pointer text-white"
            onClick={onHide}
          />
        </div>

        {/* Form */}
        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="p-6"
        >
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Name */}
            <TextField
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />

            {/* Symbol */}
            <TextField
              name="symbol"
              label="Symbol"
              variant="outlined"
              fullWidth
              value={formik.values.symbol}
              onChange={formik.handleChange}
              error={formik.touched.symbol && Boolean(formik.errors.symbol)}
              helperText={formik.touched.symbol && formik.errors.symbol}
            />

            {/* User Groups */}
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
                  (formik.values.user_groups || []).includes(opt.value)
                )}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, values) =>
                formik.setFieldValue(
                  "user_groups",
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
                    formik.touched.user_groups &&
                    Boolean(formik.errors.user_groups)
                  }
                  helperText={
                    formik.touched.user_groups && formik.errors.user_groups
                  }
                />
              )}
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
            />
          </div>

          {/* Actions */}
          <Box mt={2} className="flex justify-end gap-3">
            <button
              className="btn_outline_primary"
              type="button"
              onClick={onHide}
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

export default UnitsModal;
