import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  TextField,
  Typography,
  Chip,
  CircularProgress,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

const FunctionsModal = ({
  show,
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  const [variablesInput, setVariablesInput] = useState("");
  const validateRef = useRef(false);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Function name is required"),
    variables: Yup.array().of(Yup.string()).min(1, "Add at least one variable"),
    script: Yup.string().required("Script is required"),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      variables: data?.variables ? data.variables : [],
      script: data?.script || "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        console.log(values);

        let response;
        if (validateRef.current == true) {
          const validResponse = await apiClient.post(
            "functions/validate/",
            values
          );
          if (!validResponse.ok) {
            if (validResponse?.problem === "NETWORK_ERROR") {
              toast.error("Please check your network connection");
              return;
            }
            const backendErrors = validResponse.data;
            if (backendErrors) {
              Object.keys(backendErrors).forEach((key) => {
                const errorMessage = Array.isArray(backendErrors[key])
                  ? backendErrors[key].join(" ")
                  : backendErrors[key];
                formik.setFieldError(key, errorMessage);
              });
            }
            const errorMessage = extractErrorMessage(validResponse?.data);
            toast.error(errorMessage);
            return;
          }
          return toast.success(validResponse?.data?.message)
        }
        if (modalMode === "add") {
          response = await apiClient.post("functions/", values);
        } else {
          response = await apiClient.patch(`functions/${data?.id}/`, values);
        }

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
          const errorMessage = extractErrorMessage(response?.data);
          toast.error(errorMessage);
          return;
        }

        toast.success(
          `Function ${modalMode === "add" ? "added" : "updated"} successfully`
        );
        fetchData();
        onHide();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        validateRef.current = false;
        setSubmitting(false);
      }
    },
  });

  const handleAddVariable = (event) => {
    if (event.key === "Enter" && variablesInput.trim() !== "") {
      event.preventDefault();
      formik.setFieldValue("variables", [
        ...formik.values.variables,
        variablesInput.trim(),
      ]);
      setVariablesInput("");
    }
  };
  const handleBlurAddVariable = (event) => {
    if (variablesInput.trim() !== "") {
      formik.setFieldValue("variables", [
        ...formik.values.variables,
        variablesInput.trim(),
      ]);
      setVariablesInput("");
    }
  };
  const handleRemoveVariable = (index) => {
    const updated = formik.values.variables.filter((_, i) => i !== index);
    formik.setFieldValue("variables", updated);
  };

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[600px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {formik.isSubmitting && <LoadingOverlay />}
        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add New Function" : "Edit Function"}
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
          <div className="grid grid-cols-1 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Function Name */}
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

            {/* Variables */}
            <TextField
              fullWidth
              label="Variables"
              name="variablesInput"
              value={variablesInput}
              onChange={(e) => setVariablesInput(e.target.value)}
              onKeyDown={handleAddVariable}
              onBlur={handleBlurAddVariable}
              placeholder="Press Enter to add"
              error={
                formik.touched.variables && Boolean(formik.errors.variables)
              }
              helperText={formik.touched.variables ? formik.errors.variables : "Press Enter to add variable"}
            />
            {formik.values.variables.length > 0 && (
              <Box sx={{ mt: 1, display: "flex", flexWrap: "wrap", gap: 1 }}>
                {formik.values.variables.map((v, index) => (
                  <Chip
                    key={index}
                    label={v}
                    onDelete={() => handleRemoveVariable(index)}
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            )}

            {/* Script */}
            <TextField
              name="script"
              label="Script"
              multiline
              rows={4}
              variant="outlined"
              fullWidth
              value={formik.values.script}
              onChange={formik.handleChange}
              error={formik.touched.script && Boolean(formik.errors.script)}
              helperText={formik.touched.script && formik.errors.script}
            />
            <button
              type="button"
              className="btn_outline w-1/3 ms-auto"
              onClick={() => {
                validateRef.current = true;
                formik.submitForm();
              }}
            >
              Validate
            </button>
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
              Submit
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default FunctionsModal;
