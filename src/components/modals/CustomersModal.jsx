import React from "react";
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

const CustomersModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const countryOptions = ["Pakistan", "Saudi Arabia", "USA", "UK", "Canada"];

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    email: Yup.string().email("Invalid email").required("Email is required"),
    mobile: Yup.string()
      .required("Phone number is required")
      .matches(
        /^\+\d{1,3}-?\d{3}-?\d{3}-?\d{4}$/,
        "Phone number must be in the format +12345678901 or +1-234-567-8901"
      ),
    company_name: Yup.string().nullable(),
    country: Yup.string().required("Country is required"),
    city: Yup.string().nullable(),
    address: Yup.string().nullable(),
    description: Yup.string().nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      email: data?.email || "",
      mobile: data?.mobile || "",
      company_name: data?.company_name || "",
      country: data?.country || "",
      city: data?.city || "",
      address: data?.address || "",
      description: data?.description || "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        let response;

        if (modalMode === "add") {
          response = await apiClient.post("customer/", values);
        } else {
          response = await apiClient.patch(`customer/${data?.id}/`, values);
        }

        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(
          `Customer ${modalMode === "add" ? "added" : "updated"} successfully`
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
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-[700px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            {modalMode === "add" ? "Add New Customer" : "Edit Customer"}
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

            {/* Email */}
            <TextField
              name="email"
              label="Email"
              type="email"
              variant="outlined"
              fullWidth
              value={formik.values.email}
              onChange={formik.handleChange}
              error={formik.touched.email && Boolean(formik.errors.email)}
              helperText={formik.touched.email && formik.errors.email}
            />

            {/* Mobile */}
            <TextField
              name="mobile"
              label="Phone Number"
              type="tel"
              variant="outlined"
              fullWidth
              value={formik.values.mobile}
              onChange={formik.handleChange}
              error={formik.touched.mobile && Boolean(formik.errors.mobile)}
              helperText={formik.touched.mobile && formik.errors.mobile}
              placeholder="+12345678901 or +1-234-567-8901"
            />

            {/* Company Name */}
            <TextField
              name="company_name"
              label="Company Name"
              variant="outlined"
              fullWidth
              value={formik.values.company_name}
              onChange={formik.handleChange}
            />

            {/* Country */}
            <Autocomplete
              options={countryOptions}
              value={formik.values.country || null}
              onChange={(e, value) =>
                formik.setFieldValue("country", value || "")
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Country"
                  variant="outlined"
                  error={formik.touched.country && Boolean(formik.errors.country)}
                  helperText={formik.touched.country && formik.errors.country}
                />
              )}
            />

            {/* City */}
            <TextField
              name="city"
              label="City"
              variant="outlined"
              fullWidth
              value={formik.values.city}
              onChange={formik.handleChange}
            />

            {/* Address */}
            <TextField
              name="address"
              label="Address"
              variant="outlined"
              fullWidth
              value={formik.values.address}
              onChange={formik.handleChange}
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
            <button className="btn_outline_primary" type="button" onClick={onHide}>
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

export default CustomersModal;
