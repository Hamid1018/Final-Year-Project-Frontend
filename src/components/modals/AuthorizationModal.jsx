import React, { useState } from "react";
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

const AuthorizationModal = ({ show, onHide, onConfirm }) => {
  const validationSchema = Yup.object().shape({
    password: Yup.string().required("Password is required"),
    reason: Yup.string().required("Reason is required"),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      password: "",
      reason: "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        if (onConfirm) {
          await onConfirm(values);
        }
        onHide();
        formik.resetForm();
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
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-[500px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            Confirm Authorization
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
          <div className="grid grid-cols-1 gap-4 max-h-[calc(100vh-200px)] overflow-auto py-3 border-t border-b border-gray-200">
            

            {/* Password */}
            <TextField
              name="password"
              label="Password"
              type="password"
              variant="outlined"
              fullWidth
              value={formik.values.password}
              onChange={formik.handleChange}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={formik.touched.password && formik.errors.password}
            />

            {/* Reason */}
            <TextField
              name="reason"
              label="Reason"
              variant="outlined"
              fullWidth
              value={formik.values.reason}
              onChange={formik.handleChange}
              error={formik.touched.reason && Boolean(formik.errors.reason)}
              helperText={formik.touched.reason && formik.errors.reason}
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
                "Confirm"
              )}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default AuthorizationModal;
