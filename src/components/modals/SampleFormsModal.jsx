import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  Button,
  Checkbox,
  FormControlLabel,
  MenuItem,
  CircularProgress,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { FaPlus, FaTrash } from "react-icons/fa";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import { useFormik } from "formik";
import * as Yup from "yup";
import LoadingOverlay from "../../mui/LoadingOverlay";

const typeOptions = [
  { label: "Text", value: "text" },
  { label: "Numeric", value: "numeric" },
  { label: "Date", value: "date" },
  { label: "List", value: "list" },
  { label: "Link To Table", value: "link_to_table" },
  { label: "Attachment", value: "attachment" },
];

const linkToOptions = [
  { label: "App User", value: "app_user" },
  { label: "App Usergroup", value: "app_usergroup" },
  { label: "App Testmethod", value: "app_testmethod" },
  { label: "App Analysis", value: "app_analysis" },
  { label: "App Analysisattachment", value: "app_analysisattachment" },
  { label: "App Component", value: "app_component" },
  { label: "App Customfunction", value: "app_customfunction" },
  { label: "App Instrument", value: "app_instrument" },
  { label: "App Instrumenthistory", value: "app_instrumenthistory" },
  { label: "App Unit", value: "app_unit" },
  { label: "App Inventory", value: "app_inventory" },
  { label: "App Stock", value: "app_stock" },
  { label: "App List", value: "app_list" },
  { label: "App Value", value: "app_value" },
  { label: "App Sampleform", value: "app_sampleform" },
  { label: "App Samplefield", value: "app_samplefield" },
  { label: "App Dynamicformentry", value: "app_dynamicformentry" },
  { label: "App Customer", value: "app_customer" },
  { label: "App Requestform", value: "app_requestform" },
  { label: "App Requestfield", value: "app_requestfield" },
  { label: "App Dynamicrequestentry", value: "app_dynamicrequestentry" },
  { label: "App Product", value: "app_product" },
  { label: "App Productanalysis", value: "app_productanalysis" },
  { label: "App Grade", value: "app_grade" },
  { label: "App Sampling Point", value: "app_samplingpoint" }
]

const SampleFormsModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [loading, setLoading] = useState(false);
  const [analyses, setAnalyses] = useState([]);
  const [userGroups, setUserGroups] = useState([]);
  const [lists, setLists] = useState([]);

  const fetchLookups = async () => {
    setLoading(true);
    try {
      const [analysesRes, userGroupsRes, listsRes] = await Promise.all([
        apiClient.get("analyses/?all=true"),
        apiClient.get("user-groups/?all=true"),
        apiClient.get(`lists/?all=true`),
      ]);

      if (!analysesRes.ok) {
        if (analysesRes?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(analysesRes?.data));
        }
      } else {
        setAnalyses(Array.isArray(analysesRes?.data) ? analysesRes.data : []);
      }

      if (!userGroupsRes.ok) {
        if (userGroupsRes?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(userGroupsRes?.data));
        }
      } else {
        setUserGroups(Array.isArray(userGroupsRes?.data) ? userGroupsRes.data : []);
      }
      if (!listsRes.ok) {
        if (listsRes?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(listsRes?.data));
        }
      } else {
        setLists(Array.isArray(listsRes?.data) ? listsRes.data : []);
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

  const fieldsValidation = Yup.array()
    .of(
      Yup.object().shape({
        field_name: Yup.string().required("Field name is required"),
        field_property: Yup.string()
          .oneOf(typeOptions.map((t) => t.value), "Invalid field type")
          .required("Field type is required"),
        order: Yup.number()
          .typeError("Order must be a number")
          .integer("Order must be an integer")
          .min(1, "Order must be at least 1")
          .required("Order is required"),
        required: Yup.boolean().required("Required flag is required"),
        list_ref: Yup.number().nullable().when("field_property", {
          is: "list",
          then: (schema) => schema.typeError("List is required").required("List is required"),
          otherwise: (schema) => schema.nullable(),
        }),
        link_to_table: Yup.string().nullable().when("field_property", {
          is: "link_to_table",
          then: (schema) => schema.required("Link To Table is required"),
          otherwise: (schema) => schema.nullable(),
        }),
      })
    );

  const validationSchema = Yup.object().shape({
    sample_name: Yup.string().required("Sample name is required"),
    version: Yup.number().required("Version is required"),
    description: Yup.string().required("Description is required"),
    group_analysis_ids: Yup.array()
      .of(Yup.number()),
    // .min(1, "Select at least one analysis")
    // .required("Analysis list is required"),
    user_groups_ids: Yup.array()
      .of(Yup.number())
      .min(1, "Select at least one user group")
      .required("User groups are required"),
    fields: fieldsValidation,
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      sample_name: data?.sample_name || "",
      version: data?.version || "",
      description: data?.description || "",
      group_analysis_ids: data?.group_analysis_ids
        || [],
      user_groups_ids: Array.isArray(data?.user_groups)
        ? data.user_groups.map((g) => g?.id).filter(Boolean)
        : Array.isArray(data?.user_groups_ids)
          ? data.user_groups_ids
          : [],
      fields: Array.isArray(data?.fields)
        ? data.fields.map((f) => ({
          field_name: f?.field_name || "",
          field_property: f?.field_property || "",
          order: f?.order ?? "",
          required: typeof f?.required === "boolean" ? f.required : true,
          list_ref: typeof f?.list_ref === "number" ? f.list_ref : null,
          link_to_table: f?.link_to_table || "",
        }))
        : [],
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      try {
        setSubmitting(true);

        const payload = {
          sample_name: values.sample_name,
          version: values.version,
          description: values.description,
          group_analysis_ids: Array.isArray(values.group_analysis_ids)
            ? values.group_analysis_ids
            : [],
          user_groups_ids: Array.isArray(values.user_groups_ids)
            ? values.user_groups_ids
            : [],
          fields: (values.fields || []).map((f) => ({
            field_name: f.field_name,
            field_property: f.field_property,
            order: Number(f.order),
            required: !!f.required,
            ...(f.field_property === "list" ? { list_ref: f.list_ref } : {}),
            ...(f.field_property === "link_to_table" ? { link_to_table: f.link_to_table } : {}),
          })),
        };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("sample-forms/", payload);
        } else {
          response = await apiClient.patch(`sample-forms/${data?.id}/`, payload);
        }

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          const backendErrors = response?.data;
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
          `Sample Form ${modalMode === "add" ? "added" : "updated"} successfully`
        );
        fetchData && fetchData();
        onHide && onHide();
      } catch (err) {
        toast.error(err?.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  // Dynamic Fields handlers (Formik-based)
  const handleAdd = () => {
    const next = Array.isArray(formik.values.fields) ? [...formik.values.fields] : [];
    next.push({ field_name: "", field_property: "", order: "", required: true, list_ref: null, link_to_table: "" });
    formik.setFieldValue("fields", next);
  };

  const handleRemove = (index) => {
    const next = Array.isArray(formik.values.fields) ? [...formik.values.fields] : [];
    next.splice(index, 1);
    formik.setFieldValue("fields", next);
  };

  const handleChange = (index, field, value) => {
    const next = Array.isArray(formik.values.fields) ? [...formik.values.fields] : [];
    if (!next[index]) return;
    next[index][field] = value;
    // Reset lists if type changes away from list or link_to_table
    if (field === "field_property") {
      if (value !== "list") next[index].list_ref = null;
      if (value !== "link_to_table") next[index].link_to_table = "";
    }
    formik.setFieldValue("fields", next);
  };

  const handleExtraChange = (index, field, value) => {
    const next = Array.isArray(formik.values.fields) ? [...formik.values.fields] : [];
    if (!next[index]) return;
    next[index].extra = { ...(next[index].extra || {}), [field]: value };
    formik.setFieldValue("fields", next);
  };

  // Renderer for extra fields
  const renderExtraFields = (type, item, index) => {
    if (type === "list") {
      const options = (lists || []).map((l) => ({ label: l.name, value: l.id }));
      const selected = options.find((o) => o.value === item.list_ref) || null;
      return (
        <Autocomplete
          options={options}
          value={selected}
          getOptionLabel={(option) => option.label || ""}
          isOptionEqualToValue={(opt, val) => opt.value === val.value}
          onChange={(e, opt) => handleChange(index, "list_ref", opt ? opt.value : null)}
          renderInput={(params) => (
            <TextField
              {...params}
              label="List Reference"
              variant="outlined"
              required
              error={Boolean(formik.errors.fields?.[index]?.list_ref)}
              helperText={formik.errors.fields?.[index]?.list_ref || ""}
            />
          )}
        />
      );
    }
    if (type === "link_to_table") {
      const options = linkToOptions;
      const selected = options.find((o) => o.value === item.link_to_table) || null;
      return (
        <Autocomplete
          options={options}
          value={selected}
          getOptionLabel={(option) => option.label || ""}
          isOptionEqualToValue={(opt, val) => opt.value === val.value}
          onChange={(e, opt) => {
            const nextValue = opt ? opt.value : "";
            // Enforce dependency: selecting grades or sampling points requires product selected first
            if (nextValue === "app_grade" || nextValue === "app_samplingpoint") {
              const hasProductSelected = Array.isArray(formik.values.fields)
                ? formik.values.fields.some(
                  (f) => f.field_property === "link_to_table" && f.link_to_table === "app_product"
                )
                : false;
              if (!hasProductSelected) {
                toast.warning("Please select product first, then you can select grades or sampling points");
                return; // Do not apply the change
              }
            }
            handleChange(index, "link_to_table", nextValue);
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Link To Table"
              variant="outlined"
              required
              error={Boolean(formik.errors.fields?.[index]?.link_to_table)}
              helperText={formik.errors.fields?.[index]?.link_to_table || ""}
            />
          )}
        />
      );
    }
    return null;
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
            {modalMode === "add" ? "Add New Sample Form" : "Edit Sample Form"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={() => onHide && onHide()} />
        </div>

        {/* Form */}
        <Box component="form" onSubmit={formik.handleSubmit} noValidate className="p-6">
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Sample Name */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="sample_name"
              label="Sample Name"
              variant="outlined"
              fullWidth
              required
              value={formik.values.sample_name}
              onChange={formik.handleChange}
              error={formik.touched.sample_name && Boolean(formik.errors.sample_name)}
              helperText={formik.touched.sample_name && formik.errors.sample_name}
            />

            {/* Version */}
            <TextField
              className="sm:col-span-1 col-span-2"
              type="number"
              name="version"
              label="Version"
              variant="outlined"
              fullWidth
              required
              value={formik.values.version}
              onChange={formik.handleChange}
              error={formik.touched.version && Boolean(formik.errors.version)}
              helperText={formik.touched.version && formik.errors.version}
            />

            {/* Analysis List */}
            <Autocomplete
              className="sm:col-span-1 col-span-2"
              options={analyses || []}
              multiple
              disableCloseOnSelect
              fullWidth
              value={(analyses || []).filter((a) => (formik.values.group_analysis_ids || []).includes(a.id))}
              onChange={(e, value) =>
                formik.setFieldValue(
                  "group_analysis_ids",
                  (value || []).map((v) => v.id)
                )
              }
              getOptionLabel={(option) => option?.name || ""}
              isOptionEqualToValue={(opt, val) => opt?.id === val?.id}
              renderOption={(props, option, { selected }) => (
                <li {...props}>
                  <Checkbox style={{ marginRight: 8 }} checked={selected} />
                  {option?.name}
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Analysis List"
                  variant="outlined"
                  fullWidth
                  // required
                  error={Boolean(formik.errors.group_analysis_ids)}
                  helperText={formik.errors.group_analysis_ids || ""}
                />
              )}
            />
            {/* <TextField
              className="sm:col-span-1 col-span-2"
              name="group_analysis_list"
              label="group Analysis List"
              variant="outlined"
              fullWidth
              required
              value={formik.values.group_analysis_list}
              onChange={formik.handleChange}
              error={formik.touched.group_analysis_list && Boolean(formik.errors.group_analysis_list)}
              helperText={formik.touched.group_analysis_list && formik.errors.group_analysis_list}
            /> */}

            {/* User Groups */}
            <Autocomplete
              className="sm:col-span-1 col-span-2"
              multiple
              options={(userGroups || []).map((ug) => ({ label: ug.name, value: ug.id }))}
              value={(userGroups || [])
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
                  required
                  error={formik.touched.user_groups_ids && Boolean(formik.errors.user_groups_ids)}
                  helperText={formik.touched.user_groups_ids && formik.errors.user_groups_ids}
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
              required
              value={formik.values.description}
              onChange={formik.handleChange}
              error={formik.touched.description && Boolean(formik.errors.description)}
              helperText={formik.touched.description && formik.errors.description}
            />

            <h4 className="text_primary text-xl col-span-2">Sample Fields</h4>
            <div className="col-span-2">
              {(formik.values.fields || []).map((item, index) => (
                <div key={index} className="grid gap-4 border p-4 rounded mb-3">
                  {/* Field Name */}
                  <TextField
                    label="Field Name"
                    variant="outlined"
                    fullWidth
                    required
                    value={item.field_name}
                    onChange={(e) => handleChange(index, "field_name", e.target.value)}
                    error={Boolean(formik.touched.fields?.[index]?.field_name) && Boolean(formik.errors.fields?.[index]?.field_name)}
                    helperText={(formik.touched.fields?.[index]?.field_name && formik.errors.fields?.[index]?.field_name) || ""}
                  />

                  {/* Field Property */}
                  <TextField
                    select
                    label="Field Property"
                    variant="outlined"
                    fullWidth
                    required
                    value={item.field_property}
                    onChange={(e) => handleChange(index, "field_property", e.target.value)}
                    error={Boolean(formik.touched.fields?.[index]?.field_property) && Boolean(formik.errors.fields?.[index]?.field_property)}
                    helperText={(formik.touched.fields?.[index]?.field_property && formik.errors.fields?.[index]?.field_property) || ""}
                  >
                    {typeOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </TextField>

                  {/* Show Lists autocomplete ONLY for list or link_to_table */}
                  {(item.field_property === "list" || item.field_property === "link_to_table") && renderExtraFields(item.field_property, item, index)}

                  {/* Order */}
                  <TextField
                    label="Order"
                    variant="outlined"
                    type="number"
                    fullWidth
                    required
                    value={item.order}
                    onChange={(e) => handleChange(index, "order", e.target.value)}
                    error={Boolean(formik.touched.fields?.[index]?.order) && Boolean(formik.errors.fields?.[index]?.order)}
                    helperText={(formik.touched.fields?.[index]?.order && formik.errors.fields?.[index]?.order) || ""}
                  />

                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={!!item.required}
                        onChange={(e) => handleChange(index, "required", e.target.checked)}
                      />
                    }
                    label="Required"
                  />

                  <Button onClick={() => handleRemove(index)} variant="outlined" color="error" startIcon={<FaTrash />}>
                    Remove
                  </Button>
                </div>
              ))}

              {/* Add Button */}
              <Button onClick={handleAdd} variant="outlined" startIcon={<FaPlus />} color="primary">
                Add Field
              </Button>
            </div>
          </div>

          {/* Actions */}
          <Box mt={2} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={() => onHide && onHide()}>
              Cancel
            </button>
            <button className="btn_primary" type="submit" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? <CircularProgress color="white" size={24} /> : "Submit"}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default SampleFormsModal;
