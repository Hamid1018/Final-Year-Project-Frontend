import React, { useState, useEffect } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  CircularProgress,
  Button,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

// ---------------------------------------------------------------------------
// Preparation Type choices (key → display label)
// ---------------------------------------------------------------------------


const getPrepTypeOptions = (values = []) => {
  const validValues = Array.isArray(values)
    ? values.filter((value) => value !== undefined && value !== null && value !== "")
    : [];
  const uniqueValues = Array.from(
    new Set([
      ...validValues,
    ])
  );
  return uniqueValues.map((value) => ({
    value,
    label:
       value,
  }));
};

// Sub-type choices – only shown when type = "MPS"
const PREPARATION_SUB_TYPES = [
  { value: "PSS", label: "Preparation of Solvent Solution" },
  { value: "NSS", label: "Nicotine Standard Solution" },
];

// Standard type choices – only shown when sub-type = "NSS"
const STANDARD_TYPES = [
  { value: "NSA", label: "Nicotine Standard A" },
  { value: "NSB", label: "Nicotine Standard B" },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const findOption = (options, value) =>
  options.find((o) => o.value === value) || null;

// Calculate expiry date from current date + expiry days
const calculateExpiryDate = (expiryDays) => {
  if (!expiryDays) return "";
  const days = parseInt(expiryDays);
  if (Number.isNaN(days) || days <= 0) return "";
  
  const today = new Date();
  const expiryDate = new Date(today);
  expiryDate.setDate(today.getDate() + days);
  
  // Format as YYYY-MM-DD
  const year = expiryDate.getFullYear();
  const month = String(expiryDate.getMonth() + 1).padStart(2, "0");
  const day = String(expiryDate.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// ---------------------------------------------------------------------------
// PreparationModal
// ---------------------------------------------------------------------------
const PreparationModal = ({
  show,
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  // State for "Add Nicotine" mode in edit
  const [showAddNicotine, setShowAddNicotine] = useState(false);
  const [addingNicotine, setAddingNicotine] = useState(false);
  
  // State to store all reports in edit mode
  const [reports, setReports] = useState([]);
  const [selectedReportIndex, setSelectedReportIndex] = useState(0);

  const [content, setContent] = useState(data?.details || "");
  const [loading, setLoading] = useState(false);
  const [prepTypes, setPrepTypes] = useState([]);
  const [attachments, setAttachments] = useState(data?.attachment_paths && data?.attachment_paths.length > 0 ? data.attachment_paths : []);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const fetchPrepTypesData = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`nicotine-assay/prep_type_choices/`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setPrepTypes(response?.data);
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
    fetchPrepTypesData();
  }, []);

  // Upload files function
  const uploadFiles = async (files) => {
    if (!files || files.length === 0) return [];
    setUploadingFiles(true);
    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("file", file);
      });
      const response = await apiClient.post("upload-prep-file/", formData);
      if (!response.ok) {
        throw new Error(extractErrorMessage(response?.data));
      }
      const result = response.data;
      // Assuming the response contains a link field
      return result.path ? [result.path] : [];
    } catch (err) {
      toast.error(err?.message || "Failed to upload files");
      return [];
    } finally {
      setUploadingFiles(false);
    }
  };

  // Load reports from data prop in edit mode
  useEffect(() => {
    if (modalMode === "edit" && data?.reports && Array.isArray(data.reports)) {
      setReports(data.reports);
      setSelectedReportIndex(0);
      setAttachments(data?.attachment_paths || []);
    } else if (modalMode === "add") {
      setReports([]);
      setSelectedReportIndex(0);
      setAttachments([]);
    }
  }, [modalMode, data?.id, data?.reports, data?.attachment_paths]);

  // ------ Validation schema (prep_type is required) ------
  const validationSchema = Yup.object().shape({
    prep_type: Yup.string().required("Preparation type is required"),

    prep_sub_type: Yup.string()
      .nullable()
      .when("prep_type", {
        is: "MPS",
        then: (schema) => schema.required("Sub-type is required"),
      }),

    // Required for Phase A, B, and C
    expiry_days: Yup.number().required("Days of expiry is required"),

    // Phase A / B – required
    volume_prepared: Yup.string().when("prep_type", {
      is: (v) => v === "MPA" || v === "MPB",
      then: (schema) => schema.required("Volume prepared is required"),
      otherwise: (schema) => schema.nullable(),
    }),

    ammonium_acetate_weight: Yup.number()
      .typeError("Must be a number")
      .when("prep_type", {
        is: (v) => v === "MPA" || v === "MPB",
        then: (schema) =>
          schema.required("Ammonium acetate weight is required"),
        otherwise: (schema) => schema.nullable(),
      }),

    // pH must be 0–14 for Phase A and B
    pH_reading: Yup.number()
      .typeError("Must be a number")
      .when("prep_type", {
        is: (v) => v === "MPA" || v === "MPB",
        then: (schema) => schema.required("pH reading is required"),
        // .min(0, "pH must be between 0 and 14")
        // .max(14, "pH must be between 0 and 14"),
        otherwise: (schema) => schema.nullable(),
      }),

    // NSS – at least one standard (NSA / NSB) required
    nicotine_standard_type: Yup.string().when(["prep_type", "prep_sub_type"], {
      is: (type, sub) => type === "MPS" && sub === "NSS",
      then: (schema) => schema.required("Please select a Nicotine Standard"),
      otherwise: (schema) => schema.nullable(),
    }),

    // PSS – solvent fields required
    water_weight: Yup.number()
      .typeError("Must be a number")
      .when(["prep_type", "prep_sub_type"], {
        is: (type, sub) =>
          (type === "MPS" && sub === "PSS") || type === "PSS",
        then: (schema) => schema.required("Water volume is required"),
        otherwise: (schema) => schema.nullable(),
      }),

    methanol_weight: Yup.number()
      .typeError("Must be a number")
      .when(["prep_type", "prep_sub_type"], {
        is: (type, sub) =>
          (type === "MPS" && sub === "PSS") || type === "PSS",
        then: (schema) => schema.required("Methanol volume is required"),
        otherwise: (schema) => schema.nullable(),
      }),
  });

  // ------ Validation schema for "Add Nicotine" form ------
  const addNicotineValidationSchema = Yup.object().shape({
    prep_type: Yup.string().required("Preparation type is required"),
    expiry_days: Yup.number().required("Days of expiry is required"),
    volume_prepared: Yup.string().when("prep_type", {
      is: (v) => v === "MPA" || v === "MPB",
      then: (schema) => schema.required("Volume prepared is required"),
      otherwise: (schema) => schema.nullable(),
    }),
    ammonium_acetate_weight: Yup.number()
      .typeError("Must be a number")
      .when("prep_type", {
        is: (v) => v === "MPA" || v === "MPB",
        then: (schema) => schema.required("Ammonium acetate weight is required"),
        otherwise: (schema) => schema.nullable(),
      }),
    pH_reading: Yup.number()
      .typeError("Must be a number")
      .when("prep_type", {
        is: (v) => v === "MPA" || v === "MPB",
        then: (schema) => schema.required("pH reading is required"),
        otherwise: (schema) => schema.nullable(),
      }),
    prep_sub_type: Yup.string().nullable().when("prep_type", {
      is: "MPS",
      then: (schema) => schema.required("Sub-type is required"),
    }),
    water_weight: Yup.number()
      .typeError("Must be a number")
      .when(["prep_type", "prep_sub_type"], {
        is: (type, sub) =>
          (type === "MPS" && sub === "PSS") || type === "PSS",
        then: (schema) => schema.required("Water volume is required"),
        otherwise: (schema) => schema.nullable(),
      }),
    methanol_weight: Yup.number()
      .typeError("Must be a number")
      .when(["prep_type", "prep_sub_type"], {
        is: (type, sub) =>
          (type === "MPS" && sub === "PSS") || type === "PSS",
        then: (schema) => schema.required("Methanol volume is required"),
        otherwise: (schema) => schema.nullable(),
      }),
    nicotine_standard_type: Yup.string().when(["prep_type", "prep_sub_type"], {
      is: (type, sub) =>
        (type === "MPS" && sub === "NSS") || type === "NSS",
      then: (schema) => schema.required("Please select a Nicotine Standard"),
      otherwise: (schema) => schema.nullable(),
    }),
  });

  // ------ Formik ------
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      prep_type: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].prep_type || "" 
        : data?.prep_type || "",
      prep_sub_type: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].prep_sub_type || "" 
        : data?.prep_sub_type || "",
      expiry_days: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].expiry_days ?? "" 
        : data?.expiry_days ?? "",
      // Phase A / B fields
      volume_prepared: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].volume_prepared || "" 
        : data?.volume_prepared || "",
      ammonium_acetate_weight: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].ammonium_acetate_weight ?? "" 
        : data?.ammonium_acetate_weight ?? "",
      pH_reading: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].pH_reading ?? "" 
        : data?.pH_reading ?? "",
      // Phase C – only expiry days (handled above)
      // Solvent (PSS) fields
      water_weight: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].water_weight ?? "" 
        : data?.water_weight ?? "",
      methanol_weight: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].methanol_weight ?? "" 
        : data?.methanol_weight ?? "",
      // Nicotine (NSS) fields – nicotine_standard_type is an array (NSA, NSB, or both)
      nicotine_standard_type: (modalMode === "edit" && reports[selectedReportIndex]) 
        ? reports[selectedReportIndex].nicotine_standard_type ?? "" 
        : data?.nicotine_standard_type ?? "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);

        // On creation, only 1 nicotine assay allowed
        if (
          modalMode === "add" &&
          ((values.prep_type === "MPS" && values.prep_sub_type === "NSS"))
        ) {
          if (!values.nicotine_standard_type) {
            toast.error("Please select a Nicotine Standard (NSA or NSB)");
            return;
          }
        }

        // Build clean payload – include only relevant fields for the chosen type
        const payload = buildPayload(values);

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("nicotine-assay/", {details: content, attachments, ...payload});
        } else {
          // Update the specific report
          const reportId = reports[selectedReportIndex]?.id;
          response = await apiClient.patch(
            `nicotine-assay/${data?.id}/`,
            {details: content, attachments, ...payload},
          );
        }

        if (!response.ok) {
          let errorMsg = extractErrorMessage(response?.data);
          if (errorMsg == "Something went wrong" && response?.data?.reports && Array.isArray(response.data.reports)) {
            for (const report of response.data.reports) {
              if (report.prep_type && Array.isArray(report.prep_type) && report.prep_type.length > 0) {
                errorMsg = report.prep_type[0];
                break;
              }
              // Check other potential error fields in reports
              for (const key in report) {
                if (Array.isArray(report[key]) && report[key].length > 0) {
                  errorMsg = report[key][0];
                  break;
                }
              }
              if (errorMsg) break;
            }
          }
          toast.error(errorMsg || "An error occurred");
          return;
        }

        // Wait for response data to be fully processed
        const responseData = response.data;
        const prepId = responseData?.prep_id || responseData?.reports?.[0]?.prep_id;
        const successMsg = prepId
          ? `Preparation ${modalMode === "add" ? "added" : "updated"} successfully (ID: ${prepId})`
          : `Preparation ${modalMode === "add" ? "added" : "updated"} successfully`;

        toast.success(successMsg);
        
        // Only call fetchData if it's a real function (not the empty one from EntityModalPage)
        if (fetchData && typeof fetchData === 'function' && fetchData.toString().includes('async')) {
          await fetchData();
        }
        
        // Navigate back after API completes
        onHide();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  // ------ Formik for "Add Nicotine" form ------
  const addNicotineFormik = useFormik({
    enableReinitialize: true,
    initialValues: {
      prep_type: "",
      prep_sub_type: "",
      expiry_days: "",
      volume_prepared: "",
      ammonium_acetate_weight: "",
      pH_reading: "",
      water_weight: "",
      methanol_weight: "",
      nicotine_standard_type: "",
    },
    validationSchema: addNicotineValidationSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        setAddingNicotine(true);
        
        // Build payload (flat structure, not wrapped in reports)
        const payload = buildAddNicotinePayload(values);
        const prepId = data?.id;

        if (!prepId) {
          toast.error("Preparation ID not available");
          return;
        }

        const response = await apiClient.post(
          `nicotine-assay/${prepId}/add_nicotine/`,
          payload
        );

        if (!response.ok) {
          let errorMsg = extractErrorMessage(response?.data);
          if (errorMsg == "Something went wrong" && response?.data?.reports && Array.isArray(response.data.reports)) {
            for (const report of response.data.reports) {
              if (report.prep_type && Array.isArray(report.prep_type) && report.prep_type.length > 0) {
                errorMsg = report.prep_type[0];
                break;
              }
              // Check other potential error fields in reports
              for (const key in report) {
                if (Array.isArray(report[key]) && report[key].length > 0) {
                  errorMsg = report[key][0];
                  break;
                }
              }
              if (errorMsg) break;
            }
          }
          toast.error(errorMsg || "An error occurred");
          return;
        }

        // Wait for response to fully complete
        const responseData = response.data;
        
        toast.success("Additional preparation added successfully");
        
        // Update local reports state with new data
        if (responseData) {
          const newReports = responseData.reports || [responseData];
          setReports(newReports);
        }
        
        setShowAddNicotine(false);
        resetForm();
        
        // Only call fetchData if it's a real async function
        if (fetchData && typeof fetchData === 'function' && fetchData.toString().includes('async')) {
          await fetchData();
        }
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setAddingNicotine(false);
        setSubmitting(false);
      }
    },
  });

  // ------ Derived state ------
  const prepType = formik.values.prep_type;
  const subType = formik.values.prep_sub_type;

  const isPhaseAB = prepType === "MPA" || prepType === "MPB";
  const isPhaseC = prepType === "MPC";
  const isSolvent = prepType && !isPhaseAB && !isPhaseC;
  const isPSS = isSolvent && (prepType === "PSS" || subType === "PSS");
  const isNSS = isSolvent && (prepType === "NSS" || subType === "NSS");
  const showSubTypeDropdown = prepType === "MPS";

  // ------ Build payload – now wraps fields in a "reports" array ------
  const num = (v) => {
    if (v === null || v === undefined || v === "") return null;
    const n = parseFloat(v);
    return Number.isNaN(n) ? null : n;
  };

  const buildPayload = (v) => {
    // Base report object
    const report = {
      prep_type: v.prep_type,
      expiry_days: num(v.expiry_days),
    };

    if (isSolvent) {
      if (v.prep_type === "MPS") {
        report.prep_sub_type = v.prep_sub_type || null;
      } else {
        report.prep_sub_type = v.prep_type;
      }
    }

    if (isPhaseAB) {
      report.volume_prepared = v.volume_prepared || null;
      report.ammonium_acetate_weight = num(v.ammonium_acetate_weight);
      report.pH_reading = num(v.pH_reading);
    }

    if (isPSS) {
      report.water_weight = num(v.water_weight);
      report.methanol_weight = num(v.methanol_weight);
    }

    if (isNSS) {
      report.nicotine_standard_type = v.nicotine_standard_type || null;
    }

    // Wrap in reports array as per new API structure
    return {
      reports: [report]
    };
  };

  // ------ Build payload for "Add Nicotine" – flat structure ------
  const buildAddNicotinePayload = (v) => {
    const addNicotinePrepType = v.prep_type;
    const addNicotineSubType = v.prep_sub_type;
    const isAddPhaseAB = addNicotinePrepType === "MPA" || addNicotinePrepType === "MPB";
      const isAddSolvent = addNicotinePrepType && !isAddPhaseAB && addNicotinePrepType !== "MPC";
      const isAddPSS = isAddSolvent && (addNicotinePrepType === "PSS" || addNicotineSubType === "PSS");
      const isAddNSS = isAddSolvent && (addNicotinePrepType === "NSS" || addNicotineSubType === "NSS");
    const payload = {
      prep_type: addNicotinePrepType,
      expiry_days: num(v.expiry_days),
    };

    if (isAddSolvent) {
      payload.prep_sub_type = addNicotinePrepType === "MPS" ? addNicotineSubType || null : addNicotinePrepType;
    }

    if (isAddPhaseAB) {
      payload.volume_prepared = v.volume_prepared || null;
      payload.ammonium_acetate_weight = num(v.ammonium_acetate_weight);
      payload.pH_reading = num(v.pH_reading);
    }

    if (isAddPSS) {
      payload.water_weight = num(v.water_weight);
      payload.methanol_weight = num(v.methanol_weight);
    }

    if (isAddNSS) {
      payload.nicotine_standard_type = v.nicotine_standard_type || null;
    }

    return payload;
  };

  // ------ Reset dependent fields when type changes ------
  const handleTypeChange = (_e, option) => {
    const val = option?.value || "";
    formik.setFieldValue("prep_type", val);
    const isDirectSolvent = val && val !== "MPA" && val !== "MPB" && val !== "MPC";
    formik.setFieldValue("prep_sub_type", isDirectSolvent && val !== "MPS" ? val : "");
    // Clear other type-specific fields
    formik.setFieldValue("volume_prepared", "");
    formik.setFieldValue("ammonium_acetate_weight", "");
    formik.setFieldValue("pH_reading", "");
    formik.setFieldValue("water_weight", "");
    formik.setFieldValue("methanol_weight", "");
    formik.setFieldValue("nicotine_standard_type", "");
  };

  const handleSubTypeChange = (_e, option) => {
    const val = option?.value || "";
    formik.setFieldValue("prep_sub_type", val);
    // Reset sub-type-specific fields
    formik.setFieldValue("water_weight", "");
    formik.setFieldValue("methanol_weight", "");
    formik.setFieldValue("nicotine_standard_type", "");
  };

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
        {/* ---- Header ---- */}
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            {modalMode === "add" ? "Add Preparation" : "Edit Preparation"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer" onClick={onHide} />
        </div>

        {/* ---- Form ---- */}
        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="mt-4"
        >
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-200px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* ---- Preparation Type (always shown) ---- */}
            <Autocomplete
              options={
                modalMode === "edit"
                  ? getPrepTypeOptions([reports[selectedReportIndex]?.prep_type])
                  : getPrepTypeOptions(prepTypes)
              }
              getOptionLabel={(o) => o.label || ""}
              value={findOption(getPrepTypeOptions(prepTypes), prepType) || findOption(getPrepTypeOptions([reports[selectedReportIndex]?.prep_type]), prepType)}
              onChange={handleTypeChange}
              isOptionEqualToValue={(o, v) => o.value === v?.value}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Preparation Type"
                  variant="outlined"
                  error={
                    formik.touched.prep_type && Boolean(formik.errors.prep_type)
                  }
                  helperText={
                    formik.touched.prep_type && formik.errors.prep_type
                  }
                />
              )}
            />

            {/* ---- Days of Expiry (always shown when type selected) ---- */}
            {prepType && (
              <TextField
                name="expiry_days"
                label="Days of Expiry"
                type="number"
                variant="outlined"
                fullWidth
                value={formik.values.expiry_days}
                onChange={formik.handleChange}
                error={
                  formik.touched.expiry_days &&
                  Boolean(formik.errors.expiry_days)
                }
                helperText={
                  (formik.touched.expiry_days && formik.errors.expiry_days) ||
                  "Expiry date is auto-calculated from current date"
                }
              />
            )}

            {/* ---- Expiry Date (read-only, calculated from expiry_days) ---- */}
            {prepType && (
              <TextField
                label="Calculated Expiry Date"
                variant="outlined"
                fullWidth
                value={
                  modalMode === "edit" && data?.expiry_date
                    ? data.expiry_date
                    : formik.values.expiry_days
                      ? calculateExpiryDate(formik.values.expiry_days)
                      : ""
                }
                InputProps={{ 
                  readOnly: true,
                }}
                disabled={!formik.values.expiry_days}
                helperText={formik.values.expiry_days ? "Auto-calculated from current date + expiry days" : "Enter expiry days to calculate"}
              />
            )}

            {/* ---- Unique ID (read-only, from backend response) ---- */}
            {modalMode === "edit" && data?.unique_id && (
              <TextField
                label="Unique ID"
                variant="outlined"
                fullWidth
                value={data.unique_id}
                InputProps={{ readOnly: true }}
                disabled
              />
            )}

            {/* ---- Prep ID (auto-generated, read-only) ---- */}
            {modalMode === "edit" && data?.prep_id && (
              <TextField
                label="Preparation ID"
                variant="outlined"
                fullWidth
                value={data.prep_id}
                InputProps={{ readOnly: true }}
                disabled
                helperText="Auto-generated ID (format: TYPE-DDMMYY-NNNNN)"
              />
            )}

            {/* ---- Sub-type dropdown (only for MPS) ---- */}
            {showSubTypeDropdown && (
              <Autocomplete
                options={PREPARATION_SUB_TYPES}
                getOptionLabel={(o) => o.label || ""}
                value={findOption(PREPARATION_SUB_TYPES, subType)}
                onChange={handleSubTypeChange}
                isOptionEqualToValue={(o, v) => o.value === v?.value}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Preparation Sub-Type"
                    variant="outlined"
                    error={
                      formik.touched.prep_sub_type &&
                      Boolean(formik.errors.prep_sub_type)
                    }
                    helperText={
                      formik.touched.prep_sub_type &&
                      formik.errors.prep_sub_type
                    }
                  />
                )}
              />
            )}

            {/* ============================================================ */}
            {/* Phase A / Phase B specific fields                            */}
            {/* ============================================================ */}
            {isPhaseAB && (
              <>
                <TextField
                  name="volume_prepared"
                  label="Volume Prepared"
                  variant="outlined"
                  fullWidth
                  value={formik.values.volume_prepared}
                  onChange={formik.handleChange}
                  placeholder="e.g. 1000 ml"
                  error={
                    formik.touched.volume_prepared &&
                    Boolean(formik.errors.volume_prepared)
                  }
                  helperText={
                    formik.touched.volume_prepared &&
                    formik.errors.volume_prepared
                  }
                />

                <TextField
                  name="ammonium_acetate_weight"
                  label="Weight of Ammonium Acetate (g)"
                  type="number"
                  variant="outlined"
                  fullWidth
                  value={formik.values.ammonium_acetate_weight}
                  onChange={formik.handleChange}
                  error={
                    formik.touched.ammonium_acetate_weight &&
                    Boolean(formik.errors.ammonium_acetate_weight)
                  }
                  helperText={
                    formik.touched.ammonium_acetate_weight &&
                    formik.errors.ammonium_acetate_weight
                  }
                />

                <TextField
                  name="pH_reading"
                  label="PH Reading"
                  type="number"
                  variant="outlined"
                  fullWidth
                  inputProps={{ step: "0.1", min: 0, max: 14 }}
                  value={formik.values.pH_reading}
                  onChange={formik.handleChange}
                  error={
                    formik.touched.pH_reading &&
                    Boolean(formik.errors.pH_reading)
                  }
                  // helperText={
                  //   (formik.touched.pH_reading && formik.errors.pH_reading) ||
                  //   "Must be between 0 and 14"
                  // }
                />
              </>
            )}

            {/* ============================================================ */}
            {/* Phase C – no extra fields, only expiry days (already above)  */}
            {/* ============================================================ */}
            {isPhaseC && (
              <div className="col-span-2 text-sm text-gray-500 italic">
                Phase C only requires the expiry days above. Other fields are
                not applicable.
              </div>
            )}

            {/* ============================================================ */}
            {/* Solvent > PSS (Preparation of Solvent Solution) fields       */}
            {/* ============================================================ */}
            {isPSS && (
              <>

                <TextField
                  name="water_weight"
                  label="Water (ml)"
                  type="number"
                  variant="outlined"
                  fullWidth
                  value={formik.values.water_weight}
                  onChange={formik.handleChange}
                  error={
                    formik.touched.water_weight &&
                    Boolean(formik.errors.water_weight)
                  }
                  helperText={
                    formik.touched.water_weight && formik.errors.water_weight
                  }
                />

                <TextField
                  name="methanol_weight"
                  label="Methanol (ml)"
                  type="number"
                  variant="outlined"
                  fullWidth
                  value={formik.values.methanol_weight}
                  onChange={formik.handleChange}
                  error={
                    formik.touched.methanol_weight &&
                    Boolean(formik.errors.methanol_weight)
                  }
                  helperText={
                    formik.touched.methanol_weight &&
                    formik.errors.methanol_weight
                  }
                />
              </>
            )}

            {/* ============================================================ */}
            {/* Solvent > NSS (Nicotine Standard Solution) fields            */}
            {/* ============================================================ */}
            {/* {isNSS && (
              <>
                <Autocomplete
                  options={STANDARD_TYPES}
                  getOptionLabel={(o) => o.label || ""}
                  value={findOption(
                    STANDARD_TYPES,
                    formik.values.nicotine_standard_type,
                  )}
                  isOptionEqualToValue={(o, v) => o.value === v?.value}
                  onChange={(_e, selected) =>
                    formik.setFieldValue(
                      "nicotine_standard_type",
                      selected?.value || "",
                    )
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Nicotine Standard"
                      variant="outlined"
                      error={
                        formik.touched.nicotine_standard_type &&
                        Boolean(formik.errors.nicotine_standard_type)
                      }
                      helperText={
                        (formik.touched.nicotine_standard_type &&
                          formik.errors.nicotine_standard_type) ||
                        "Select a Nicotine Standard"
                      }
                    />
                  )}
                />
              </>
            )} */}
          </div>
        
    <div style={{ height: '200px' }}>
  <ReactQuill 
    theme="snow" 
    value={content} 
    onChange={setContent} 
    style={{ height: '60%' }}
    placeholder="Start typing..."
  />
</div>

          {/* ---- Attachments ---- */}
          <Box mt={2}>
            <Typography variant="h6" className="text_primary mb-2">
              Attachments
            </Typography>
            {attachments.length > 0 && (
              <Box mb={2}>
                <Typography variant="body2" className="mb-1">
                  Current attachments:
                </Typography>
                {attachments.map((attachment, index) => (
                  <Box key={index} display="flex" alignItems="center" mb={1} >
                    <Typography variant="body2" sx={{ flexGrow: 1 }}>
                      {attachment}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={() => {
                        const newAttachments = attachments.filter((_, i) => i !== index);
                        setAttachments(newAttachments);
                      }}
                      title="Remove attachment"
                    >
                      <RxCross1 />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            )}
            <TextField
              type="file"
              label="Upload Files"
              InputLabelProps={{ shrink: true }}
              // inputProps={{ multiple: true }}
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) {
                  const newLinks = await uploadFiles(files);
                  setAttachments([...attachments, ...newLinks]);
                }
                // Reset the input
                e.target.value = null;
              }}
              disabled={uploadingFiles}
              helperText={uploadingFiles ? "Uploading..." : "Select files to upload"}
              fullWidth
            />
          </Box>

          {/* ---- Reports Table (Edit Mode Only) ---- */}
          {modalMode === "edit" && reports.length > 0 && !showAddNicotine && (
            <>
              <Divider className="my-4" />
              <Typography variant="h6" className="text_primary mb-2">
                All Preparations ({reports.length})
              </Typography>
              
              <TableContainer component={Paper} variant="outlined" className="mb-4">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>Prep ID</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Sub-Type</TableCell>
                      <TableCell>Expiry Days</TableCell>
                      <TableCell>Expiry Date</TableCell>
                      {/* <TableCell>Actions</TableCell> */}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reports.map((report, index) => {
                      const typeMap = {
                        MPA: "Phase A",
                        MPB: "Phase B",
                        MPC: "Phase C",
                        MPS: "Solvent",
                      };
                      const subMap = {
                        PSS: "Solvent Solution",
                        NSS: "Nicotine Standard",
                      };
                      
                      return (
                        <TableRow 
                          key={report.id || index}
                          selected={index === selectedReportIndex}
                          onClick={() => {
                            setSelectedReportIndex(index);
                            formik.resetForm();
                          }}
                          sx={{
                            cursor: "pointer",
                            backgroundColor: index === selectedReportIndex ? "#e3f2fd" : "inherit",
                            "&:hover": {
                              backgroundColor: "#f5f5f5",
                            },
                          }}
                        >
                          <TableCell>{index + 1}</TableCell>
                          <TableCell>{report.prep_id || "-"}</TableCell>
                          <TableCell>{typeMap[report.prep_type] || report.prep_type}</TableCell>
                          <TableCell>{report.prep_sub_type ? subMap[report.prep_sub_type] || report.prep_sub_type : "-"}</TableCell>
                          <TableCell>{report.expiry_days || "-"}</TableCell>
                          <TableCell>{report.expiry_date || "-"}</TableCell>
                          {/* <TableCell>
                            <IconButton
                              className="bg_primary"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedReportIndex(index);
                                formik.resetForm();
                              }}
                              title="Edit this preparation"
                            >
                              <FaEdit />
                            </IconButton>
                          </TableCell> */}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}

          {/* ---- Actions ---- */}
          <Box mt={2} className="flex justify-between gap-3">
            {/* Add Another Preparation button - only in edit mode */}
            {modalMode === "edit" && !showAddNicotine && (
              <Button
                variant="outlined"
                startIcon={<FaPlus />}
                color="primary"
                onClick={() => {
                  setShowAddNicotine(true);
                  if (reports.length > 0) {
                    addNicotineFormik.setFieldValue("prep_type", reports[0].prep_type);
                  }
                }}
              >
                Add Another Preparation
              </Button>
            )}
            
            <div className="flex gap-3 ml-auto">
              <button
                className="btn_outline_primary"
                type="button"
                onClick={onHide}
              >
                Cancel
              </button>
              {!showAddNicotine && (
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
              )}
            </div>
          </Box>
        </Box>

          {/* ---- Add Nicotine Form (shown in edit mode) ---- */}
          {showAddNicotine && (
            <>
              <Divider className="my-4" />
              <Typography variant="h6" className="text_primary mb-3">
                Add Another Preparation
              </Typography>

              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  addNicotineFormik.handleSubmit(e);
                }}
                noValidate
              >
                <div className="grid grid-cols-2 gap-4 max-h-[400px] overflow-auto py-3">
                  {/* Preparation Type */}
                  <Autocomplete
                    options={
                      modalMode === "edit"
                        ? getPrepTypeOptions([reports[0]?.prep_type || data?.prep_type])
                        : getPrepTypeOptions(prepTypes)
                    }
                    getOptionLabel={(o) => o.label || ""}
                    value={findOption(getPrepTypeOptions(prepTypes), addNicotineFormik.values.prep_type) || findOption(getPrepTypeOptions([reports[0]?.prep_type || data?.prep_type]), addNicotineFormik.values.prep_type)}
                    onChange={(_e, option) => {
                      const val = option?.value || "";
                      const isDirectSolvent = val && val !== "MPA" && val !== "MPB" && val !== "MPC";
                      addNicotineFormik.setFieldValue("prep_type", val);
                      addNicotineFormik.setFieldValue("prep_sub_type", isDirectSolvent && val !== "MPS" ? val : "");
                      addNicotineFormik.setFieldValue("volume_prepared", "");
                      addNicotineFormik.setFieldValue("ammonium_acetate_weight", "");
                      addNicotineFormik.setFieldValue("pH_reading", "");
                      addNicotineFormik.setFieldValue("water_weight", "");
                      addNicotineFormik.setFieldValue("methanol_weight", "");
                      addNicotineFormik.setFieldValue("nicotine_standard_type", "");
                    }}
                    isOptionEqualToValue={(o, v) => o.value === v?.value}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Preparation Type"
                        variant="outlined"
                        error={
                          addNicotineFormik.touched.prep_type && 
                          Boolean(addNicotineFormik.errors.prep_type)
                        }
                        helperText={
                          addNicotineFormik.touched.prep_type && 
                          addNicotineFormik.errors.prep_type
                        }
                      />
                    )}
                  />

                  {/* Days of Expiry */}
                  {addNicotineFormik.values.prep_type && (
                    <TextField
                      name="expiry_days"
                      label="Days of Expiry"
                      type="number"
                      variant="outlined"
                      fullWidth
                      value={addNicotineFormik.values.expiry_days}
                      onChange={addNicotineFormik.handleChange}
                      error={
                        addNicotineFormik.touched.expiry_days &&
                        Boolean(addNicotineFormik.errors.expiry_days)
                      }
                      helperText={
                        addNicotineFormik.touched.expiry_days && 
                        addNicotineFormik.errors.expiry_days
                      }
                    />
                  )}

                  {/* Sub-type for Solvent */}
                  {addNicotineFormik.values.prep_type === "MPS" && (
                    <Autocomplete
                      options={PREPARATION_SUB_TYPES}
                      getOptionLabel={(o) => o.label || ""}
                      value={findOption(PREPARATION_SUB_TYPES, addNicotineFormik.values.prep_sub_type)}
                      onChange={(_e, option) => {
                        const val = option?.value || "";
                        addNicotineFormik.setFieldValue("prep_sub_type", val);
                        addNicotineFormik.setFieldValue("water_weight", "");
                        addNicotineFormik.setFieldValue("methanol_weight", "");
                        addNicotineFormik.setFieldValue("nicotine_standard_type", "");
                      }}
                      isOptionEqualToValue={(o, v) => o.value === v?.value}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Preparation Sub-Type"
                          variant="outlined"
                          error={
                            addNicotineFormik.touched.prep_sub_type &&
                            Boolean(addNicotineFormik.errors.prep_sub_type)
                          }
                          helperText={
                            addNicotineFormik.touched.prep_sub_type &&
                            addNicotineFormik.errors.prep_sub_type
                          }
                        />
                      )}
                    />
                  )}

                  {/* Phase A/B fields */}
                  {(addNicotineFormik.values.prep_type === "MPA" || 
                    addNicotineFormik.values.prep_type === "MPB") && (
                    <>
                      <TextField
                        name="volume_prepared"
                        label="Volume Prepared"
                        variant="outlined"
                        fullWidth
                        value={addNicotineFormik.values.volume_prepared}
                        onChange={addNicotineFormik.handleChange}
                        placeholder="e.g. 1000 ml"
                        error={
                          addNicotineFormik.touched.volume_prepared &&
                          Boolean(addNicotineFormik.errors.volume_prepared)
                        }
                        helperText={
                          addNicotineFormik.touched.volume_prepared &&
                          addNicotineFormik.errors.volume_prepared
                        }
                      />

                      <TextField
                        name="ammonium_acetate_weight"
                        label="Weight of Ammonium Acetate (g)"
                        type="number"
                        variant="outlined"
                        fullWidth
                        value={addNicotineFormik.values.ammonium_acetate_weight}
                        onChange={addNicotineFormik.handleChange}
                        error={
                          addNicotineFormik.touched.ammonium_acetate_weight &&
                          Boolean(addNicotineFormik.errors.ammonium_acetate_weight)
                        }
                        helperText={
                          addNicotineFormik.touched.ammonium_acetate_weight &&
                          addNicotineFormik.errors.ammonium_acetate_weight
                        }
                      />

                      <TextField
                        name="pH_reading"
                        label="PH Reading"
                        type="number"
                        variant="outlined"
                        fullWidth
                        inputProps={{ step: "0.1", min: 0, max: 14 }}
                        value={addNicotineFormik.values.pH_reading}
                        onChange={addNicotineFormik.handleChange}
                        error={
                          addNicotineFormik.touched.pH_reading &&
                          Boolean(addNicotineFormik.errors.pH_reading)
                        }
                        helperText={
                          addNicotineFormik.touched.pH_reading &&
                          addNicotineFormik.errors.pH_reading
                        }
                      />
                    </>
                  )}

                  {/* Phase C info */}
                  {addNicotineFormik.values.prep_type === "MPC" && (
                    <div className="col-span-2 text-sm text-gray-500 italic">
                      Phase C only requires the expiry days above.
                    </div>
                  )}

                  {/* PSS fields */}
                  {addNicotineFormik.values.prep_type === "MPS" && 
                   addNicotineFormik.values.prep_sub_type === "PSS" && (
                    <>
                      <TextField
                        name="water_weight"
                        label="Water (ml)"
                        type="number"
                        variant="outlined"
                        fullWidth
                        value={addNicotineFormik.values.water_weight}
                        onChange={addNicotineFormik.handleChange}
                        error={
                          addNicotineFormik.touched.water_weight &&
                          Boolean(addNicotineFormik.errors.water_weight)
                        }
                        helperText={
                          addNicotineFormik.touched.water_weight && 
                          addNicotineFormik.errors.water_weight
                        }
                      />

                      <TextField
                        name="methanol_weight"
                        label="Methanol (ml)"
                        type="number"
                        variant="outlined"
                        fullWidth
                        value={addNicotineFormik.values.methanol_weight}
                        onChange={addNicotineFormik.handleChange}
                        error={
                          addNicotineFormik.touched.methanol_weight &&
                          Boolean(addNicotineFormik.errors.methanol_weight)
                        }
                        helperText={
                          addNicotineFormik.touched.methanol_weight && 
                          addNicotineFormik.errors.methanol_weight
                        }
                      />
                    </>
                  )}

                  {/* NSS fields */}
                  {addNicotineFormik.values.prep_type === "MPS" && 
                   addNicotineFormik.values.prep_sub_type === "NSS" && (
                    <Autocomplete
                      options={STANDARD_TYPES}
                      getOptionLabel={(o) => o.label || ""}
                      value={findOption(STANDARD_TYPES, addNicotineFormik.values.nicotine_standard_type)}
                      isOptionEqualToValue={(o, v) => o.value === v?.value}
                      onChange={(_e, selected) =>
                        addNicotineFormik.setFieldValue(
                          "nicotine_standard_type",
                          selected?.value || ""
                        )
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Nicotine Standard"
                          variant="outlined"
                          error={
                            addNicotineFormik.touched.nicotine_standard_type &&
                            Boolean(addNicotineFormik.errors.nicotine_standard_type)
                          }
                          helperText={
                            addNicotineFormik.touched.nicotine_standard_type &&
                            addNicotineFormik.errors.nicotine_standard_type
                          }
                        />
                      )}
                    />
                  )}
                </div>

                {/* Add Nicotine Actions */}
                <Box className="flex justify-end gap-3">
                  <button
                    className="btn_outline_primary"
                    type="button"
                    onClick={() => {
                      setShowAddNicotine(false);
                      addNicotineFormik.resetForm();
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn_primary"
                    type="submit"
                    disabled={addingNicotine}
                  >
                    {addingNicotine ? (
                      <CircularProgress color="white" size={24} />
                    ) : (
                      "Add Preparation"
                    )}
                  </button>
                </Box>
              </Box>
            </>
          )}
      </div>
    </div>
  );
};

export default PreparationModal;
