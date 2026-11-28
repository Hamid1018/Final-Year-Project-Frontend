import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  TextField,
  Typography,
  Autocomplete,
  MenuItem,
  Checkbox,
  FormControlLabel,
  CircularProgress,
  Chip,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import apiClient from "../../api/apiClient";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

// Rounding options per spec
const roundingOptions = [
  { label: "Decimal Places W/0.5 Up", value: 1 },
  { label: "Decimal Places W/0.5 Odd Up", value: 2 },
];

// Backend type values are Title Case based on payload example
const typeOptions = [
  { label: "Text", value: "Text" },
  { label: "Numeric", value: "Numeric" },
  { label: "List", value: "List" },
];

/*
  Modes:
  - edit (default): expects id prop and PATCHes to backend
  - local: no id required, returns payload to parent via onSave callback
*/
const ManageComponentModal = ({
  show,
  onHide,
  id,
  allComponents,
  mode = "edit",
  initialLocalValues = null,
  onSave,
  sampleEdit=false
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [componentData, setComponentData] = useState(null);
  const [units, setUnits] = useState([]);
  const [lists, setLists] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [specLimitInput, setSpecLimitInput] = useState("");

  const isApiMode = mode === "api";
  const componentId = isApiMode ? (initialLocalValues?.id || id) : id;

  const unitOptions = useMemo(
    () =>
      units.map((u) => ({
        label: u.symbol ? `${u.name} (${u.symbol})` : u.name,
        value: u.id,
      })),
    [units]
  );

  const listNameOptions = useMemo(
    () => lists.map((l) => ({ label: l.name, value: l.id })),
    [lists]
  );

  const functionOptions = useMemo(
    () =>
      (functions || []).map((f) => ({
        label: f.name,
        value: f.id,
        variables:
          typeof f.variables === "string"
            ? f.variables
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : Array.isArray(f.variables)
            ? f.variables
            : [],
      })),
    [functions]
  );

  const componentOptions = useMemo(
    () =>
      (allComponents || []).map((c) => ({
        label: c?.label ?? c?.name ?? "",
        value: sampleEdit ? c?.sample_id : String(c?.value ?? c?.id ?? c?.name ?? ""),
        id: c?.id || c?.sample_id,
        name: c?.name ?? c?.label,
      })),
    [allComponents]
  );

  const fetchUnits = async () => {
    try {
      const response = await apiClient.get("units/?all=true");
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      const arr = response?.data?.results ?? response?.data ?? [];
      setUnits(arr || []);
    } catch (err) {
      toast.error(err?.message || "Failed to fetch units");
    }
  };

  const fetchLists = async () => {
    try {
      const response = await apiClient.get("lists/?all=true");
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      const arr = response?.data?.results ?? response?.data ?? [];
      setLists(arr || []);
    } catch (err) {
      toast.error(err?.message || "Failed to fetch lists");
    }
  };

  const fetchFunctions = async () => {
    try {
      const response = await apiClient.get("functions/?all=true");
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      const arr = response?.data?.results ?? response?.data ?? [];
      setFunctions(arr || []);
    } catch (err) {
      toast.error(err?.message || "Failed to fetch functions");
    }
  };

  const fetchComponent = async () => {
    if (!componentId || mode !== "edit") return;
    try {
      setLoading(true);
      const response = await apiClient.get(sampleEdit ? `sample-components/${componentId}/` : `components/${componentId}/`);
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      setComponentData(response.data);
    } catch (err) {
      toast.error(err?.message || "Failed to fetch component");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!show) return;
    fetchUnits();
    fetchLists();
    fetchFunctions();
  }, [show]);

  useEffect(() => {
    if (!show) return;
    fetchComponent();
  }, [show, componentId, mode]);

  const initialState = {
    name: "",
    type: "Text",
    unit_id: "",
    spec_limits: [],
    description: "",
    acceptance_criteria: "",
    optional: false,
    calculated: false,
    minimum: "",
    maximum: "",
    rounding: "",
    decimal_places: "",
    list_id: "",
    function_id: "",
    parameters: [],
  };

  const initialValues = mode === "edit" && componentData
    ? {
        name: componentData?.name ?? initialState.name,
        type: componentData?.type ?? initialState.type,
        unit_id: componentData?.unit_id ?? initialState.unit_id,
        spec_limits: componentData?.spec_limits ?? initialState.spec_limits,
        description: componentData?.description ?? initialState.description,
        acceptance_criteria: componentData?.acceptance_criteria ?? initialState.acceptance_criteria,
        optional: componentData?.optional ?? initialState.optional,
        calculated: componentData?.calculated ?? initialState.calculated,
        minimum: componentData?.minimum ?? initialState.minimum,
        maximum: componentData?.maximum ?? initialState.maximum,
        rounding: componentData?.rounding ?? initialState.rounding,
        decimal_places: componentData?.decimal_places ?? initialState.decimal_places,
        list_id: componentData?.list_id ?? initialState.list_id,
        function_id:
          componentData?.function?.id ?? componentData?.function_id ?? initialState.function_id,
        parameters: Array.isArray(componentData?.parameters)
          ? componentData.parameters.map((p) => ({
              parameter: p?.parameter,
              component: String(
                typeof p?.component === "object" && p?.component !== null
                  ? p.component.id ?? p.component.name ?? ""
                  : p?.component ?? ""
              ),
            }))
          : initialState.parameters,
      }
    : initialLocalValues
    ? {
        name: initialLocalValues?.name ?? initialState.name,
        type: initialLocalValues?.type ?? initialState.type,
        unit_id: initialLocalValues?.unit_id ?? initialState.unit_id,
        spec_limits: initialLocalValues?.spec_limits ?? initialState.spec_limits,
        description: initialLocalValues?.description ?? initialState.description,
        acceptance_criteria: initialLocalValues?.acceptance_criteria ?? initialState.acceptance_criteria,
        optional: initialLocalValues?.optional ?? initialState.optional,
        calculated: initialLocalValues?.calculated ?? initialState.calculated,
        minimum: initialLocalValues?.minimum ?? initialState.minimum,
        maximum: initialLocalValues?.maximum ?? initialState.maximum,
        rounding: initialLocalValues?.rounding ?? initialState.rounding,
        decimal_places: initialLocalValues?.decimal_places ?? initialState.decimal_places,
        list_id: initialLocalValues?.list_id ?? initialState.list_id,
        function_id:
          initialLocalValues?.function?.id ?? initialLocalValues?.function_id ?? initialState.function_id,
        parameters: Array.isArray(initialLocalValues?.parameters)
          ? initialLocalValues.parameters.map((p) => ({
              parameter: p?.parameter,
              component: String(
                typeof p?.component === "object" && p?.component !== null
                  ? p.component.id ?? p.component.name ?? ""
                  : p?.component ?? ""
              ),
            }))
          : initialState.parameters,
      }
    : initialState;

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    type: Yup.mixed().oneOf(["Text", "Numeric", "List"]).required("Type is required"),
    unit_id: Yup.number().nullable(),
    spec_limits: Yup.array(),
    description: Yup.string().nullable(),
    acceptance_criteria: Yup.string().nullable(),
    optional: Yup.boolean(),
    calculated: Yup.boolean(),
    minimum: Yup.number().nullable(),
    maximum: Yup.number().nullable(),
    rounding: Yup.number().nullable(),
    decimal_places: Yup.number().nullable(),
    list_id: Yup.number().nullable(),
    function_id: Yup.number()
      .nullable()
      .when("calculated", {
        is: true,
        then: (schema) => schema.required("Function is required"),
      }),
        parameters: Yup.array().of(
      Yup.object().shape({
        parameter: Yup.string().when("$calculated", {
          is: true,
          then: (schema) => schema.required("Parameter is required"),
        }),
        component: Yup.string().when("$calculated", {
          is: true,
          then: (schema) => schema.required("Component is required"),
        }),
      })
    ).when("calculated", {
      is: true,
      then: (schema) =>
        schema.min(1, "At least one parameter is required").required("Parameters are required"),
    })

  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues,
    validationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    context: { calculated: initialValues.calculated },
    onSubmit: async (values) => {
      try {
        setSaving(true);
        const payload = {
          name: values.name,
          type: values.type,
          unit_id: values.unit_id || undefined,
          // Preserve spec_limits as entered for Text/List types instead of forcing numeric parsing
          spec_limits: Array.isArray(values.spec_limits)
            ? values.spec_limits
                .map((v) => (typeof v === "string" ? v.trim() : v))
                .filter((v) => v !== "" && v !== null && v !== undefined)
            : [],
          description: values.description || "",
          optional: !!values.optional,
          calculated: !!values.calculated,
          minimum:
            values.minimum === "" || values.minimum === null
              ? undefined
              : Number(values.minimum),
          maximum:
            values.maximum === "" || values.maximum === null
              ? undefined
              : Number(values.maximum),
          rounding:
            values.rounding === "" || values.rounding === null
              ? undefined
              : Number(values.rounding),
          decimal_places:
            values.decimal_places === "" || values.decimal_places === null
              ? undefined
              : Number(values.decimal_places),
          acceptance_criteria: values.acceptance_criteria || "",
          list_id: values.list_id || undefined,
        };

        if (values.calculated) {
          payload.function_id = values.function_id || undefined;
          if (Array.isArray(values.parameters) && values.parameters.length) {
            payload.parameters = values.parameters.map((p) => {
              const comp = p.component;
              const num = parseInt(comp, 10);
              return {
                parameter: p.parameter,
                component: isNaN(num) ? { name: comp } : num,
              };
            });
          }
        }

        let response;
        if (isApiMode) {
          if (componentId) {
            response = await apiClient.patch(sampleEdit ? `sample-components/${componentId}/` : `components/${componentId}/`, payload);
          } else {
            response = await apiClient.post("components/", payload);
          }
          if (!response.ok) {
            toast.error(extractErrorMessage(response?.data));
            return;
          }
          onSave && onSave({ ...payload, id: response.data.id });
        } else {
          if (componentId) {
            response = await apiClient.patch(sampleEdit ? `sample-components/${componentId}/` : `components/${componentId}/`, payload);
            if (!response.ok) {
              toast.error(extractErrorMessage(response?.data));
              return;
            }
            onSave && onSave({ ...payload, id: componentId });
          } else {
            onSave && onSave(payload);
          }
        }

        toast.success(`Component ${componentId ? "updated" : "created"} successfully`);
        onHide && onHide();
      } catch (err) {
        toast.error(err?.message || "Unexpected error occurred");
      } finally {
        setSaving(false);
      }
    },
  });

  const { values, handleChange, handleSubmit, setFieldValue, touched, errors } = formik;
  
  useEffect(() => {
    formik.setFormikState((prev) => ({
      ...prev,
      context: { calculated: values.calculated },
    }));
  }, [values.calculated]);

  const handleSpecLimitKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      const input = (specLimitInput ?? "").trim();
      if (input === "") return;
      if (formik.values?.type === "List") {
        const selectedList = lists.find((list) => list?.id === formik?.values?.list_id);
        if (selectedList) {
          const valueExists = selectedList.values.some((item) => item.value === input);
          if (!valueExists) {
            toast.warning(
              `"${input}" is not a valid value in the selected list, it must be one of: ${selectedList.values
                .map((item) => item.value)
                .join(", ")}`
            );
            return;
          }
        } else {
          toast.warning("Please select list first");
          return;
        }
      }
      const next = Array.isArray(values.spec_limits) ? [...values.spec_limits] : [];
      if (!next.includes(input)) {
        next.push(input);
        setFieldValue("spec_limits", next);
      }
      setSpecLimitInput("");
    }
  };

  const handleRemoveSpecLimit = (index) => {
    const next = (values.spec_limits || []).filter((_, i) => i !== index);
    setFieldValue("spec_limits", next);
  };

  const selectedFunction = useMemo(
    () => (functionOptions || []).find((o) => o.value === values.function_id) || null,
    [functionOptions, values.function_id]
  );

  const setParameterComponentFor = (paramName, componentIdOrName) => {
    const arr = Array.isArray(values.parameters) ? [...values.parameters] : [];
    const idx = arr.findIndex((p) => p.parameter === paramName);
    if (idx >= 0) {
      arr[idx] = { ...arr[idx], component: String(componentIdOrName === "" ? undefined : componentIdOrName) };
    } else {
      arr.push({ parameter: paramName, component: String(componentIdOrName === "" ? undefined : componentIdOrName) });
    }
    setFieldValue("parameters", arr);
  };

  useEffect(() => {
    if (!values.calculated) {
      setFieldValue("parameters", []);
      return;
    }
    if (!selectedFunction) {
      return;
    }
    const existing = Array.isArray(values.parameters) ? values.parameters : [];
    const next = (selectedFunction.variables || []).map((v) => {
      const found = existing.find((p) => p.parameter === v);
      return { parameter: v, component: found ? found.component : "" };
    });
    setFieldValue("parameters", next);
  }, [values.function_id, selectedFunction, setFieldValue, values.calculated]);

  const currentType = (values.type || "Text").toLowerCase();

  const renderExtraFields = () => {
    switch (currentType) {
      case "text":
        return (
          <>
            {/* Unit */}
            <Autocomplete
              className="col-span-2"
              options={unitOptions}
              value={unitOptions.find((o) => o.value === values.unit_id) || null}
              getOptionLabel={(opt) => opt.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, option) => setFieldValue("unit_id", option ? option.value : "")}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Unit"
                  variant="outlined"
                  error={touched.unit_id && Boolean(errors.unit_id)}
                  helperText={touched.unit_id && errors.unit_id}
                />
              )}
            />

            {/* Spec Limits input */}
            {sampleEdit && <TextField
              className="col-span-2"
              label="Spec Limits"
              variant="outlined"
              value={specLimitInput}
              onChange={(e) => setSpecLimitInput(e.target.value)}
              onKeyDown={handleSpecLimitKeyDown}
              placeholder="Type a number and press Enter"
            />}
            {/* Spec Limits chips (below) */}
            <Box className="col-span-2" sx={{ mt: 1, display: "flex", flexWrap: "wrap", gap: 1 }}>
              {(values.spec_limits || []).map((v, idx) => (
                <Chip
                  key={idx}
                  label={String(v)}
                  onDelete={() => handleRemoveSpecLimit(idx)}
                  variant="outlined"
                  color="primary"
                />
              ))}
            </Box>

            {/* Calculated */}
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!values.calculated}
                  onChange={(e) => setFieldValue("calculated", e.target.checked)}
                />
              }
              label="Calculated"
            />

            {values.calculated && (
              <>
                {/* Function */}
                <Autocomplete
                  className="col-span-2"
                  options={functionOptions}
                  value={(functionOptions || []).find((o) => o.value === values.function_id) || null}
                  getOptionLabel={(opt) => opt.label}
                  isOptionEqualToValue={(opt, val) => opt.value === val.value}
                  onChange={(e, option) => setFieldValue("function_id", option ? option.value : "")}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Function"
                      variant="outlined"
                      error={touched.function_id && Boolean(errors.function_id)}
                      helperText={touched.function_id && errors.function_id}
                    />
                  )}
                />

                {/* Parameters mapping */}
                {selectedFunction && (
                  <div className="col-span-2 grid grid-cols-2 gap-4">
                    {selectedFunction.variables.map((param, index) => {
                      const compKey = (values.parameters || []).find((p) => p.parameter === param)?.component;
                      const compValue = (componentOptions || []).find((c) => String(c.value) === String(compKey)) || null;
                      const paramError = touched.parameters?.[index]?.component && errors.parameters?.[index]?.component;
                      return (
                        <React.Fragment key={param}>
                          <Autocomplete
                            options={(selectedFunction.variables || []).map((v) => ({ label: v, value: v }))}
                            value={{ label: param, value: param }}
                            readOnly
                            disabled
                            renderInput={(params) => (
                              <TextField {...params} label="Parameter" variant="outlined" />
                            )}
                          />
                          <Autocomplete
                            options={componentOptions || []}
                            value={compValue}
                            getOptionLabel={(opt) => opt.label}
                            isOptionEqualToValue={(opt, val) => String(opt.value) === String(val.value)}
                            onChange={(e, option) => {
                              setParameterComponentFor(param, option ? option.value : "")
                              formik.setFieldTouched(`parameters[${index}].component`, true, true);
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="Component"
                                variant="outlined"
                                error={Boolean(
                                  touched.parameters?.[index]?.component &&
                                  errors.parameters?.[index]?.component
                                )}
                                helperText={
                                  touched.parameters?.[index]?.component &&
                                  errors.parameters?.[index]?.component
                                }
                              />
                            )}
                          />
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        );

      case "numeric":
        return (
          <>
            {/* Unit */}
            <Autocomplete
              className="col-span-2"
              options={unitOptions}
              value={unitOptions.find((o) => o.value === values.unit_id) || null}
              getOptionLabel={(opt) => opt.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, option) => setFieldValue("unit_id", option ? option.value : "")}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Unit"
                  variant="outlined"
                  error={touched.unit_id && Boolean(errors.unit_id)}
                  helperText={touched.unit_id && errors.unit_id}
                />
              )}
            />

            {/* Minimum */}
            <TextField
              type="number"
              label="Minimum"
              variant="outlined"
              value={values.minimum ?? ""}
              onChange={(e) => setFieldValue("minimum", e.target.value)}
            />

            {/* Maximum */}
            <TextField
              type="number"
              label="Maximum"
              variant="outlined"
              value={values.maximum ?? ""}
              onChange={(e) => setFieldValue("maximum", e.target.value)}
            />

            {/* Rounding */}
            <Autocomplete
              options={roundingOptions}
              value={roundingOptions.find((o) => o.value === Number(values.rounding)) || null}
              getOptionLabel={(opt) => opt.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, option) => setFieldValue("rounding", option ? option.value : "")}
              renderInput={(params) => <TextField {...params} label="Rounding" variant="outlined" />}
            />

            {/* Decimal Places */}
            <TextField
              type="number"
              label="Decimal Places"
              variant="outlined"
              value={values.decimal_places ?? ""}
              onChange={(e) => setFieldValue("decimal_places", e.target.value)}
            />

            {/* Calculated */}
            <FormControlLabel
              control={
                <Checkbox
                  checked={!!values.calculated}
                  onChange={(e) => setFieldValue("calculated", e.target.checked)}
                />
              }
              label="Calculated"
            />

            {values.calculated && (
              <>
                {/* Function */}
                <Autocomplete
                  className="col-span-2"
                  options={functionOptions}
                  value={(functionOptions || []).find((o) => o.value === values.function_id) || null}
                  getOptionLabel={(opt) => opt.label}
                  isOptionEqualToValue={(opt, val) => opt.value === val.value}
                  onChange={(e, option) => setFieldValue("function_id", option ? option.value : "")}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Function"
                      variant="outlined"
                      error={touched.function_id && Boolean(errors.function_id)}
                      helperText={touched.function_id && errors.function_id}
                    />
                  )}
                />

                {/* Parameters mapping */}
                {selectedFunction && (
                  <div className="col-span-2 grid grid-cols-2 gap-4">
                    {selectedFunction.variables.map((param, index) => {
                      const compKey = (values.parameters || []).find((p) => p.parameter === param)?.component;
                      const compValue = (componentOptions || []).find((c) => String(c.value) === String(compKey)) || null;
                      const paramError = touched.parameters?.[index]?.component && errors.parameters?.[index]?.component;
                      return (
                        <React.Fragment key={param}>
                          <Autocomplete
                            options={(selectedFunction.variables || []).map((v) => ({ label: v, value: v }))}
                            value={{ label: param, value: param }}
                            readOnly
                            disabled
                            renderInput={(params) => (
                              <TextField {...params} label="Parameter" variant="outlined" />
                            )}
                          />
                          <Autocomplete
                            options={componentOptions || []}
                            value={compValue}
                            getOptionLabel={(opt) => opt.label}
                            isOptionEqualToValue={(opt, val) => String(opt.value) === String(val.value)}
                            onChange={(e, option) => {
                              setParameterComponentFor(param, option ? option.value : "")
                              formik.setFieldTouched(`parameters[${index}].component`, true, true);
                            }}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label="Component"
                                variant="outlined"
                                error={Boolean(
                                  touched.parameters?.[index]?.component &&
                                  errors.parameters?.[index]?.component
                                )}
                                helperText={
                                  touched.parameters?.[index]?.component &&
                                  errors.parameters?.[index]?.component
                                }
                              />
                            )}
                          />
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        );

      case "list":
        return (
          <>
            {/* Unit */}
            <Autocomplete
              className="col-span-2"
              options={unitOptions}
              value={unitOptions.find((o) => o.value === values.unit_id) || null}
              getOptionLabel={(opt) => opt.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, option) => setFieldValue("unit_id", option ? option.value : "")}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Unit"
                  variant="outlined"
                  error={touched.unit_id && Boolean(errors.unit_id)}
                  helperText={touched.unit_id && errors.unit_id}
                />
              )}
            />

            {/* List Name */}
            <Autocomplete
              className="col-span-2"
              options={listNameOptions}
              value={listNameOptions.find((o) => o.value === values.list_id) || null}
              getOptionLabel={(opt) => opt.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, option) => setFieldValue("list_id", option ? option.value : "")}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="List Name"
                  variant="outlined"
                  error={touched.list_id && Boolean(errors.list_id)}
                  helperText={touched.list_id && errors.list_id}
                />
              )}
            />

            {/* Spec Limits input */}
            <TextField
              className="col-span-2"
              label="Spec Limits"
              variant="outlined"
              value={specLimitInput}
              onChange={(e) => setSpecLimitInput(e.target.value)}
              onKeyDown={handleSpecLimitKeyDown}
              placeholder="Type a number and press Enter"
            />
            {/* Spec Limits chips (below) */}
            <Box className="col-span-2" sx={{ mt: 1, display: "flex", flexWrap: "wrap", gap: 1 }}>
              {(values.spec_limits || []).map((v, idx) => (
                <Chip
                  key={idx}
                  label={String(v)}
                  onDelete={() => handleRemoveSpecLimit(idx)}
                  variant="outlined"
                  color="primary"
                />
              ))}
            </Box>
          </>
        );

      default:
        return null;
    }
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
        {loading && <LoadingOverlay />}

        {/* Header */}
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            {componentId ? "Edit Component" : "Add Component"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer" onClick={onHide} />
        </div>

        {/* Form */}
        <Box component="form" onSubmit={handleSubmit} noValidate className="mt-4">
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-200px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Name */}
            <TextField
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              value={values.name}
              onChange={handleChange}
              error={touched.name && Boolean(errors.name)}
              helperText={touched.name && errors.name}
            />

            {/* Type */}
            <TextField
              select
              name="type"
              label="Type"
              variant="outlined"
              fullWidth
              value={values.type}
              onChange={(e) => setFieldValue("type", e.target.value)}
              error={touched.type && Boolean(errors.type)}
              helperText={touched.type && errors.type}
            >
              {typeOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {/* Description */}
            <TextField
              className="col-span-2"
              name="description"
              label="Description"
              multiline
              rows={3}
              variant="outlined"
              fullWidth
              value={values.description}
              onChange={handleChange}
            />

            {/* Acceptance Criteria */}
            <TextField
              className="col-span-2"
              name="acceptance_criteria"
              label="Acceptance Criteria"
              multiline
              rows={3}
              variant="outlined"
              fullWidth
              value={values.acceptance_criteria}
              onChange={handleChange}
            />

            {/* Dynamic fields based on type */}
            <div className="col-span-2 grid grid-cols-2 gap-4">{renderExtraFields()}</div>

            {/* Optional */}
            <FormControlLabel
              control={
                <Checkbox
                  name="optional"
                  checked={!!values.optional}
                  onChange={(e) => setFieldValue("optional", e.target.checked)}
                />
              }
              label="Optional"
            />
          </div>

          {/* Footer Actions */}
          <Box mt={2} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={onHide}>
              Cancel
            </button>
            <button className="btn_primary" type="submit" disabled={saving}>
              {saving ? <CircularProgress color="white" size={24} /> : "Submit"}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default ManageComponentModal;