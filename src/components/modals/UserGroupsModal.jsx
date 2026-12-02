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

const UserGroupsModal = ({
  show,
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`users/?all=true`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setUsers(response?.data);
    } catch (error) {
      console.error(error?.message || "Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Group name is required"),
    users: Yup.array().of(Yup.number()).min(1, "Select at least one user"),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      users: data?.users || [],
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      try {
        setSubmitting(true);
        let response;
        if (modalMode === "add") {
          response = await apiClient.post("user-groups/", values);
        } else {
          response = await apiClient.patch(`user-groups/${data?.id}/`, values);
        }

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          const backendErrors = response.data;
          if (backendErrors) {
            Object.keys(backendErrors).forEach((key) => {
              // Join array errors into a single string
              const errorMessage = Array.isArray(backendErrors[key])
                ? backendErrors[key].join(" ")
                : backendErrors[key];

              formik.setFieldError(key, errorMessage);
            });
          }
          const errorMessage = extractErrorMessage(response?.data);
          toast.error(errorMessage);
          return;
        }

        toast.success(
          `User group ${modalMode === "add" ? "added" : "updated"} successfully`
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

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-[700px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}
        {/* Header */}
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            {modalMode === "add" ? "Add New User Group" : "Edit User Group"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer" onClick={onHide} />
        </div>

        {/* Form */}
        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="mt-4"
        >
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-200px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Group Name */}
            <TextField
              name="name"
              label="Group Name"
              variant="outlined"
              fullWidth
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />

            {/* Assigned Users */}
            <Autocomplete
              multiple
              options={users.map((u) => ({ label: u.name, value: u.id }))}
              value={users
                .filter((u) => formik.values.users.includes(u.id))
                .map((u) => ({ label: u.name, value: u.id }))}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(option, value) =>
                option.value === value.value
              }
              onChange={(e, value) => {
                formik.setFieldValue(
                  "users",
                  value ? value.map((v) => v.value) : []
                );
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Assigned Users"
                  variant="outlined"
                  error={formik.touched.users && Boolean(formik.errors.users)}
                  helperText={formik.touched.users && formik.errors.users}
                />
              )}
            />
          </div>

          {/* Footer Buttons */}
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

export default UserGroupsModal;
