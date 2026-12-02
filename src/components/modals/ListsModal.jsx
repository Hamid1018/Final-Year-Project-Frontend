import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  CircularProgress,
  Chip,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

const ListsModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [loading, setLoading] = useState(false);
  const [userGroups, setUserGroups] = useState([]);
  const [valueInput, setValueInput] = useState("");

  const typeOptions = [
    { label: "Analyses List", value: "analyses_list" },
    { label: "Sample Form Field", value: "sample_form_field" },
    { label: "Component", value: "component" },
    { label: "Request Form Field", value: "request_form_field" },
    { label: "Mail List", value: "mail_list" },
  ];

  const fetchUserGroups = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`user-groups/?all=true`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      setUserGroups(response.data);
    } catch (error) {
      console.error(error?.message || "Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserGroups();
  }, []);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    type: Yup.string().required("Type is required"),
    user_groups_ids: Yup.array()
    .of(Yup.number())
    .min(1, "At least one user group is required"),
    description: Yup.string().nullable(),
    values: Yup.array().of(
      Yup.object().shape({
        value: Yup.string().required("Value cannot be empty"),
      })
    ),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      type: data?.type || "",
      user_groups_ids: data?.user_groups_ids || [],
      description: data?.description || "",
      values: data?.values || [], // preload values if editing
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        let response;
        if (modalMode === "add") {
          response = await apiClient.post("lists/", values);
        } else {
          response = await apiClient.patch(`lists/${data?.id}/`, values);
        }

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(
          `List ${modalMode === "add" ? "added" : "updated"} successfully`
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

  const handleAddValue = (event) => {
    if (event.key === "Enter" && valueInput.trim() !== "") {
      event.preventDefault();
      formik.setFieldValue("values", [
        ...formik.values.values,
        { value: valueInput.trim() },
      ]);
      setValueInput("");
    }
  };

  const handleRemoveValue = (index) => {
    const updated = formik.values.values.filter((_, i) => i !== index);
    formik.setFieldValue("values", updated);
  };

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
            {modalMode === "add" ? "Add New List" : "Edit List"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={onHide} />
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

            {/* Type */}
            <Autocomplete
              options={typeOptions}
              value={
                typeOptions.find((opt) => opt.value === formik.values.type) ||
                null
              }
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, value) =>
                formik.setFieldValue("type", value ? value.value : "")
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Type"
                  variant="outlined"
                  error={formik.touched.type && Boolean(formik.errors.type)}
                  helperText={formik.touched.type && formik.errors.type}
                />
              )}
            />

            {/* User Groups */}
            <Autocomplete
              multiple
              className="col-span-2"
              options={userGroups.map((ug) => ({
                label: ug.name,
                value: ug.id,
              }))}
              value={userGroups
                .map((ug) => ({ label: ug.name, value: ug.id }))
                .filter((ug) => formik.values.user_groups_ids.includes(ug.value))}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, values) =>
                formik.setFieldValue(
                  "user_groups_ids",
                  values.map((v) => v.value) // ✅ store only IDs
                )
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="User Groups"
                  variant="outlined"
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

            {/* Values */}
            {formik.values.values.length > 0 && (
              <Box sx={{ mt: 1, display: "flex", flexWrap: "wrap", gap: 1 }}>
                {formik.values.values.map((v, index) => (
                  <Chip
                    key={index}
                    label={v.value}
                    onDelete={() => handleRemoveValue(index)}
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            )}
            <TextField
            className="col-span-2"
              fullWidth
              label="Values"
              name="valueInput"
              value={valueInput}
              onChange={(e) => setValueInput(e.target.value)}
              onKeyDown={handleAddValue}
              placeholder="Press Enter to add"
            />
          </div>

          {/* Footer */}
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

export default ListsModal;
