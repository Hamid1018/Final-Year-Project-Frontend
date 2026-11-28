import React from "react";
import {
  TextField,
  Button,
  Typography,
  CircularProgress,
} from "@mui/material";
import { useSelector } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import apiClient from "../api/apiClient";
import { extractErrorMessage } from "../modules/helpers";

const PasswordUpdate = () => {
  const { user } = useSelector((state) => state.auth);

  const validationSchema = Yup.object().shape({
    old_password: Yup.string().required("Current password is required"),
    new_password: Yup.string()
      .min(8, "New password must be at least 8 characters")
      .required("New password is required"),
    confirm_password: Yup.string()
      .oneOf([Yup.ref("new_password")], "Passwords must match")
      .required("Confirm password is required"),
  });

  const formik = useFormik({
    initialValues: {
      old_password: "",
      new_password: "",
      confirm_password: "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        setSubmitting(true);

        const payload = {
          old_password: values.old_password,
          new_password: values.new_password,
          confirm_password: values.confirm_password,
        };

        const response = await apiClient.patch(`profile/`, payload);

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }

          const backendErrors = response.data;
          if (backendErrors) {
            Object.keys(backendErrors).forEach((key) => {
              const errorMessage = Array.isArray(backendErrors[key])
                ? backendErrors[key].join(" ")
                : backendErrors[key];
              formik.setFieldError(key, errorMessage);
            });
          }

          const errorMessage = extractErrorMessage(response?.data) || "Failed to update password";
          toast.error(errorMessage);
          return;
        }

        toast.success("Password updated successfully");
        resetForm();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="py-3 mt-12">
      <Typography variant="h4" gutterBottom className="mb-6">
        Change Password
      </Typography>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-2xl shadow-md">
        {/* Current Password */}
        <div>
          <TextField
            fullWidth
            label="Current Password"
            name="old_password"
            type="password"
            value={formik.values.old_password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.old_password && Boolean(formik.errors.old_password)}
            helperText={formik.touched.old_password && formik.errors.old_password}
            variant="outlined"
          />
        </div>

        {/* New Password */}
        <div>
          <TextField
            fullWidth
            label="New Password"
            name="new_password"
            type="password"
            value={formik.values.new_password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.new_password && Boolean(formik.errors.new_password)}
            helperText={formik.touched.new_password && formik.errors.new_password}
            variant="outlined"
          />
        </div>

        {/* Confirm New Password */}
        <div>
          <TextField
            fullWidth
            label="Confirm New Password"
            name="confirm_password"
            type="password"
            value={formik.values.confirm_password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.confirm_password && Boolean(formik.errors.confirm_password)}
            helperText={formik.touched.confirm_password && formik.errors.confirm_password}
            variant="outlined"
          />
        </div>

        {/* Submit Button */}
        <div className="md:col-span-2">
          <div className="flex justify-end gap-4">
            <button
              type="button"
              className="btn btn_outline"
              onClick={() => formik.resetForm()}
              disabled={formik.isSubmitting}
            >
              Cancel
            </button>
            <button
              className="btn btn_primary"
              onClick={() => formik.handleSubmit()}
              disabled={formik.isSubmitting}
            >
              {formik.isSubmitting ? (
                <CircularProgress color="white" size={24} />
              ) : (
                "Update Password"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PasswordUpdate;