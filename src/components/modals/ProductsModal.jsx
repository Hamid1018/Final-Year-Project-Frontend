import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  Checkbox,
  CircularProgress,
  FormControlLabel,
} from "@mui/material";
import { RxCross1, RxCrossCircled } from "react-icons/rx";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import { useFormik } from "formik";
import * as Yup from "yup";
import LoadingOverlay from "../../mui/LoadingOverlay";
import ManageComponentModal from "./ManageComponentModal";

const ProductsModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [loading, setLoading] = useState(false);
  const [analyses, setAnalyses] = useState([]);
  const [userGroups, setUserGroups] = useState([]);
  const [samplingPoints, setSamplingPoints] = useState([]);
  const [grades, setGrades] = useState([]);
  const [showManageComponentsModal, setShowManageComponentsModal] = useState(false);
  const [currentComponent, setCurrentComponent] = useState(null);
  const [allComponents, setAllComponents] = useState([]);
  const [componentMap, setComponentMap] = useState({});

  useEffect(() => {
    if (!data?.analyses_data) return;

    const map = {};

    data.analyses_data.forEach(item => {
      item.component_ids.forEach((componentId, index) => {
        map[componentId] = item.sample_component_ids[index];
      });
    });

    setComponentMap(map);
  }, [data]);

  const getSampleComponentId = (componentId) => {
    return componentMap[componentId] ?? null;
  };


  const fetchLookups = async () => {
    setLoading(true);
    try {
      const [analysesRes, userGroupsRes, samplingPointsRes, gradesRes] = await Promise.all([
        apiClient.get("analyses/?all=true"),
        apiClient.get("user-groups/?all=true"),
        apiClient.get("sampling-points/?all=true"),
        apiClient.get("grades/?all=true"),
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

      if (!samplingPointsRes.ok) {
        if (samplingPointsRes?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(samplingPointsRes?.data));
        }
      } else {
        setSamplingPoints(Array.isArray(samplingPointsRes?.data) ? samplingPointsRes.data : []);
      }

      if (!gradesRes.ok) {
        if (gradesRes?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(gradesRes?.data));
        }
      } else {
        setGrades(Array.isArray(gradesRes?.data) ? gradesRes.data : []);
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

  const analysisEntrySchema = Yup.object().shape({
    analysis_id: Yup.number().required("Analysis is required"),
    display_order: Yup.number().nullable(),
    component_ids: Yup.array().of(Yup.number()).notRequired(),
  });

  const analysisGroupSchema = Yup.object().shape({
    // sampling_point_id: Yup.number().required("Sampling point is required"),    
    // grade_id: Yup.number().required("Grade is required"),
    analyses: Yup.array().of(analysisEntrySchema).min(1, "Select at least one analysis"),
  });

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    version: Yup.number().required("Version is required"),
    erp_code: Yup.string(),
    document_code: Yup.string(),
    description: Yup.string(),
    user_groups_ids: Yup.array()
      .of(Yup.number())
      .min(1, "Select at least one user group")
      .required("User groups are required"),
    product_type: Yup.string().required("Product type is required"),
    analyses_data: Yup.array().of(analysisGroupSchema).min(0, "Add at least one group"),
  });

  const normalizeDisplayOrder = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };

  const resequenceDisplayOrders = (values) => {
    const groups = Array.isArray(values?.analyses_data) ? values.analyses_data : [];

    const entries = [];
    groups.forEach((group, groupIndex) => {
      (group?.analyses || []).forEach((item, analysisIndex) => {
        entries.push({
          groupIndex,
          analysisIndex,
          item,
          order: Number(item?.display_order),
        });
      });
    });

    const validEntries = entries.filter((entry) => Number.isFinite(entry.order) && entry.order > 0);
    const invalidEntries = entries.filter((entry) => !Number.isFinite(entry.order) || entry.order <= 0);

    validEntries.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      if (a.groupIndex !== b.groupIndex) return a.groupIndex - b.groupIndex;
      return a.analysisIndex - b.analysisIndex;
    });

    const resequenced = [...validEntries, ...invalidEntries];
    const nextValues = groups.map((group) => ({ ...group, analyses: [...(group?.analyses || [])] }));

    resequenced.forEach((entry, index) => {
      nextValues[entry.groupIndex].analyses[entry.analysisIndex].display_order = index + 1;
    });

    return nextValues;
  };

  const getDisplayOrderError = (values, displayOrder) => {
    const parsedValue = Number(displayOrder);

    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      return "Display order is required";
    }

    const matches = (values?.analyses_data || [])
      .flatMap((group) => (group?.analyses || []).map((item) => Number(item?.display_order)))
      .filter((value) => Number.isFinite(value) && value > 0 && value === parsedValue);

    return matches.length > 1 ? "Display order must be unique" : "";
  };

  const getErrorMessage = (error) => {
    if (!error) return "";
    if (typeof error === "string") return error;
    if (Array.isArray(error)) {
      return error.map((item) => getErrorMessage(item)).filter(Boolean).join(" ");
    }
    if (typeof error === "object") {
      return Object.values(error)
        .map((item) => getErrorMessage(item))
        .filter(Boolean)
        .join(" ");
    }
    return "";
  };

  const toGrouped = (input) => {
    if (!Array.isArray(input)) return [];
    // If already grouped shape
    if (input.some((g) => Array.isArray(g?.analyses))) {
      return input.map((group) => ({
        sampling_point_id: group?.sampling_point_id ?? null,
        grade_id: group?.grade_id ?? null,
        analyses: Array.isArray(group?.analyses)
          ? group.analyses.map((a) => ({
            analysis_id: a?.analysis_id,
            display_order: a?.display_order ?? null,
            component_ids: Array.isArray(a?.component_ids) ? a.component_ids : [],
          }))
          : [],
      }));
    }
    // Else it's a flat list with sampling_point_id/grade_id on each
    const map = new Map();
    input.forEach((item) => {
      const sp = item?.sampling_point_id ?? null;
      const gr = item?.grade_id ?? null;
      const key = `${sp}|${gr}`;
      if (!map.has(key)) {
        map.set(key, { sampling_point_id: sp, grade_id: gr, analyses: [] });
      }
      map.get(key).analyses.push({
        analysis_id: item?.analysis_id,
        display_order: item?.display_order ?? null,
        component_ids: Array.isArray(item?.component_ids) ? item.component_ids : [],
      });
    });
    return Array.from(map.values());
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      version: data?.version || 1,
      erp_code: data?.erp_code || "",
      document_code: data?.document_code || "",
      shelf_life: data?.shelf_life || "",
      description: data?.description || "",
      product_type: data?.product_type || "",
      user_groups_ids: Array.isArray(data?.user_groups_ids)
        ? data.user_groups_ids
        : Array.isArray(data?.user_groups)
          ? data.user_groups.map((g) => g?.id).filter(Boolean)
          : [],
      analyses_data: toGrouped(data?.analyses_data) || [],
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      try {
        setSubmitting(true);

        const allOrders = (values.analyses_data || [])
          .flatMap((group) => (group?.analyses || []).map((item) => Number(item?.display_order)))
          .filter((value) => Number.isFinite(value) && value > 0);

        const hasDuplicateDisplayOrders = allOrders.some((value) => allOrders.filter((item) => item === value).length > 1);
        const hasMissingDisplayOrders = (values.analyses_data || [])
          .some((group) => (group?.analyses || []).some((item) => !Number.isFinite(Number(item?.display_order)) || Number(item?.display_order) <= 0));

        if (hasDuplicateDisplayOrders || hasMissingDisplayOrders) {
          setFieldError("analyses_data", hasDuplicateDisplayOrders ? "Display order values must be unique." : "Each analysis needs a valid display order.");
          toast.error(hasDuplicateDisplayOrders ? "Display order values must be unique." : "Each analysis needs a valid display order.");
          return;
        }

        // Clean payload: only include component_ids when not empty
        const cleanedGroups = (values.analyses_data || []).map((group) => ({
          sampling_point_id: group?.sampling_point_id,
          grade_id: group?.grade_id,
          analyses: (group.analyses || []).map((a) => {
            const base = {
              analysis_id: a.analysis_id,
              display_order: Number(a.display_order),
            };
            if (Array.isArray(a.component_ids) && a.component_ids.length > 0) {
              base.component_ids = a.component_ids;
            }
            return base;
          }),
        }));

        const payload = {
          name: values.name,
          version: values.version,
          erp_code: values.erp_code || "",
          document_code: values.document_code || "",
          shelf_life: values.shelf_life || "",
          description: values.description,
          product_type: values.product_type,
          user_groups_ids: Array.isArray(values.user_groups_ids)
            ? values.user_groups_ids
            : [],
          analyses_data: cleanedGroups,
        };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("products/", payload);
        } else {
          response = await apiClient.patch(`products/${data?.id}/`, payload);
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
          `Product ${modalMode === "add" ? "added" : "updated"} successfully`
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

  if (!show) return null;

  const addGroup = () => {
    const next = [...(formik.values.analyses_data || [])];
    next.push({ sampling_point_id: null, grade_id: null, analyses: [] });
    formik.setFieldValue("analyses_data", next);
  };

  const removeGroup = (idx) => {
    const next = [...(formik.values.analyses_data || [])];
    next.splice(idx, 1);
    formik.setFieldValue("analyses_data", next);
  };
  const typeOptions = [
    { label: "Finished Goods", value: "FINISHED_GOODS" },
    { label: "Blend", value: "BLEND" },
    { label: "Raw Materials", value: "RAW_MATERIALS" },
    { label: "Packaging Materials", value: "PACKAGING_MATERIALS" },
    { label: "Flavour Materials", value: "FLAVOUR_MATERIALS" },
  ];

  const analysesDataError = getErrorMessage(formik.errors.analyses_data);

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[900px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}

        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add New Product" : "Edit Product"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={() => onHide && onHide()} />
        </div>

        {/* Form */}
        <Box component="form" onSubmit={formik.handleSubmit} noValidate className="p-6">
          <div className="grid grid-cols-2 gap-4 py-3 border-t border-b border-gray-200">
            {/* Name */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              required
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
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

            {/* ERP Code */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="erp_code"
              label="ERP Code"
              variant="outlined"
              fullWidth
              value={formik.values.erp_code}
              onChange={formik.handleChange}
              error={formik.touched.erp_code && Boolean(formik.errors.erp_code)}
              helperText={formik.touched.erp_code && formik.errors.erp_code}
            />

            {/* Document Code */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="document_code"
              label="Document Code"
              variant="outlined"
              fullWidth
              value={formik.values.document_code}
              onChange={formik.handleChange}
              error={formik.touched.document_code && Boolean(formik.errors.document_code)}
              helperText={formik.touched.document_code && formik.errors.document_code}
            />

            {/* Shelf Life */}
            <TextField
              className="sm:col-span-1 col-span-2"
              name="shelf_life"
              label="Shelf Life"
              variant="outlined"
              fullWidth
              value={formik.values.shelf_life}
              onChange={formik.handleChange}
              error={formik.touched.shelf_life && Boolean(formik.errors.shelf_life)}
              helperText={formik.touched.shelf_life && formik.errors.shelf_life}
            />

            {/* Product Type */}
            <Autocomplete
              className="sm:col-span-1 col-span-2"
              options={typeOptions}
              value={
                typeOptions.find((opt) => opt.value === formik.values.product_type) ||
                null
              }
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, value) =>
                formik.setFieldValue("product_type", value ? value.value : "")
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Product Type *"
                  variant="outlined"
                  error={formik.touched.product_type && Boolean(formik.errors.product_type)}
                  helperText={formik.touched.product_type && formik.errors.product_type}
                />
              )}
            />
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
              value={formik.values.description}
              onChange={formik.handleChange}
              error={formik.touched.description && Boolean(formik.errors.description)}
              helperText={formik.touched.description && formik.errors.description}
            />
          </div>

          {/* Groups Section */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text_primary text-xl">Properties</h4>
              <button type="button" className="btn_primary" onClick={addGroup}>Add</button>
            </div>

            {(formik.values.analyses_data || []).length === 0 && (
              <div className="text-gray-600">No property is added. Click "Add" to start.</div>
            )}

            <div className="grid grid-cols-1 gap-5">
              {(formik.values.analyses_data || []).map((group, gIdx) => {
                const groupAnalyses = group.analyses || [];

                return (
                  <div key={gIdx} className="border p-4 rounded bg_secondary">
                    <div className="flex items-start justify-end mb-3">
                      {/* <Typography variant="subtitle1" className="">Group #{gIdx + 1}</Typography> */}
                      <button type="button" className="btn_outline_danger" onClick={() => removeGroup(gIdx)}><RxCrossCircled /></button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <Autocomplete
                        freeSolo
                        clearOnBlur
                        options={(samplingPoints || []).map((sp) => ({ label: sp.name, value: sp.id }))}
                        value={(samplingPoints || [])
                          .map((sp) => ({ label: sp.name, value: sp.id }))
                          .find((opt) => opt?.value === group?.sampling_point_id) || null}
                        onChange={(e, val) => {
                          const next = [...formik.values.analyses_data];
                          next[gIdx].sampling_point_id = val?.value ?? null;
                          formik.setFieldValue("analyses_data", next);
                        }}
                        onKeyDown={async (e) => {
                          if (e.key === "Enter") {
                            const input = e.target.value?.trim();
                            if (!input) return;
                            e.preventDefault();
                            try {
                              const res = await apiClient.post("sampling-points/", { name: input });
                              if (!res.ok) {
                                toast.error(extractErrorMessage(res?.data) || "Failed to create sampling point");
                                return;
                              }
                              const created = res.data;
                              setSamplingPoints((prev) => [...prev, created]);
                              const next = [...formik.values.analyses_data];
                              next[gIdx].sampling_point_id = created.id;
                              formik.setFieldValue("analyses_data", next);
                              toast.success("Sampling point created");
                            } catch (err) {
                              toast.error(err?.message || "Failed to create sampling point");
                            }
                          }
                        }}
                        renderInput={(params) => (
                          <TextField {...params} label="Sampling Point" variant="outlined" fullWidth />
                        )}
                        getOptionLabel={(option) => option?.label || ""}
                        isOptionEqualToValue={(opt, val) => opt.value === val.value}
                      />

                      <Autocomplete
                        freeSolo
                        clearOnBlur
                        options={(grades || []).map((g) => ({ label: g.name, value: g.id }))}
                        value={(grades || [])
                          .map((g) => ({ label: g.name, value: g.id }))
                          .find((opt) => opt.value === group?.grade_id) || null}
                        onChange={(e, val) => {
                          const next = [...formik.values.analyses_data];
                          next[gIdx].grade_id = val?.value ?? null;
                          formik.setFieldValue("analyses_data", next);
                        }}
                        onKeyDown={async (e) => {
                          if (e.key === "Enter") {
                            const input = e.target.value?.trim();
                            if (!input) return;
                            e.preventDefault();
                            try {
                              const res = await apiClient.post("grades/", { name: input });
                              if (!res.ok) {
                                toast.error(extractErrorMessage(res?.data) || "Failed to create grade");
                                return;
                              }
                              const created = res.data;
                              setGrades((prev) => [...prev, created]);
                              const next = [...formik.values.analyses_data];
                              next[gIdx].grade_id = created.id;
                              formik.setFieldValue("analyses_data", next);
                              toast.success("Grade created");
                            } catch (err) {
                              toast.error(err?.message || "Failed to create grade");
                            }
                          }
                        }}
                        renderInput={(params) => (
                          <TextField {...params} label="Grade" variant="outlined" fullWidth />
                        )}
                        getOptionLabel={(option) => option?.label || ""}
                        isOptionEqualToValue={(opt, val) => opt.value === val.value}
                      />
                    </div>

                    {/* Analyses selection per group */}
                    <Autocomplete
                      className="mb-3"
                      options={analyses || []}
                      multiple
                      disableCloseOnSelect
                      fullWidth
                      value={(analyses || []).filter((a) =>
                        (groupAnalyses || []).some((ga) => ga.analysis_id === a.id)
                      )}
                      onChange={(e, value) => {
                        const next = [...formik.values.analyses_data];
                        const existing = next[gIdx].analyses || [];
                        const updated = (value || []).map((v) => {
                          const match = existing.find((x) => x.analysis_id === v.id);
                          if (match) {
                            return match;
                          }
                          return {
                            analysis_id: v.id,
                            component_ids: [],
                            display_order: "",
                          };
                        });
                        next[gIdx].analyses = updated;
                        formik.setFieldValue("analyses_data", resequenceDisplayOrders({ ...formik.values, analyses_data: next }));
                        formik.setFieldError("analyses_data", "");
                      }}
                      getOptionLabel={(option) => option?.name || ""}
                      isOptionEqualToValue={(opt, val) => opt?.id === val?.id}
                      renderOption={(props, option, { selected }) => (
                        <li {...props} key={option.id}>
                          <Checkbox style={{ marginRight: 8 }} checked={selected} />
                          {option?.name}
                        </li>
                      )}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Analyses"
                          variant="outlined"
                          fullWidth
                          error={formik.touched.analyses_data && Boolean(formik.errors.analyses_data)}
                          helperText={formik.touched.analyses_data ? analysesDataError : ""}
                        />
                      )}
                    />

                    {/* Selected analyses in group with components */}
                    {(groupAnalyses || []).length > 0 ? (
                      <div className="grid lg:grid-cols-2 grid-cols-1 gap-4">
                        {(groupAnalyses || []).map((ga, ai) => {
                          const analysis = analyses?.find((a) => a?.id === ga?.analysis_id);
                          const components = analysis?.components || [];
                          const selectedComponentIds = ga?.component_ids || [];

                          const handleComponentsChange = (newSelected) => {
                            const next = [...formik.values.analyses_data];
                            next[gIdx].analyses[ai].component_ids = newSelected;
                            formik.setFieldValue("analyses_data", next);
                          };

                          return (
                            <div key={`${ga.analysis_id}-${ai}`} className="border p-4 rounded bg-white">
                              <Typography variant="subtitle1" className="mb-2">
                                {analysis?.name || "Loading..."}
                              </Typography>

                              <TextField
                                type="number"
                                size="small"
                                label="Display Order"
                                value={ga.display_order ?? ""}
                                onChange={(e) => {
                                  const next = [...formik.values.analyses_data];
                                  const parsed = Number(e.target.value);
                                  next[gIdx].analyses[ai].display_order = Number.isFinite(parsed) && parsed > 0 ? parsed : "";
                                  formik.setFieldValue("analyses_data", next);
                                  formik.setFieldError("analyses_data", "");
                                }}
                                inputProps={{ min: 1 }}
                                sx={{ mb: 2 }}
                                fullWidth
                                error={Boolean(getDisplayOrderError(formik.values, ga.display_order))}
                                helperText={getDisplayOrderError(formik.values, ga.display_order)}
                              />

                              {components?.length > 0 ? (
                                <div className="border !border-gray-400 p-4 rounded-md">
                                  {components.map((c) => {
                                    const isChecked = selectedComponentIds.includes(c.id);

                                    return (
                                      <div key={c.id} className="flex items-center justify-between mb-2">
                                        <FormControlLabel
                                          control={
                                            <Checkbox
                                              checked={isChecked}
                                              onChange={(e) => {
                                                let newSelected;
                                                if (e.target.checked) {
                                                  newSelected = [...selectedComponentIds, c.id];
                                                } else {
                                                  newSelected = selectedComponentIds.filter((id) => id !== c.id);
                                                }
                                                handleComponentsChange(newSelected);
                                              }}
                                            />
                                          }
                                          label={c.name}
                                        />

                                        {isChecked && (
                                          <button
                                            type="button"
                                            className="btn btn_success"
                                            onClick={() => {
                                              const sampleCompId = getSampleComponentId(c?.id);
                                              if (!sampleCompId) return toast.warning("Please save first to manage component.");
                                              setShowManageComponentsModal(true);
                                              setCurrentComponent(sampleCompId);
                                              setAllComponents(
                                                components.filter((comp) => selectedComponentIds.includes(comp.id))
                                              );
                                            }}
                                          >
                                            Manage
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="text-center text-xl">Components not available</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-gray-600">No analyses selected.</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <Box mt={3} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={() => onHide && onHide()}>
              Cancel
            </button>
            <button className="btn_primary" type="submit" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? <CircularProgress color="white" size={24} /> : "Submit"}
            </button>
          </Box>
        </Box>
      </div>

      {showManageComponentsModal && (
        <ManageComponentModal
          show={showManageComponentsModal}
          onHide={() => setShowManageComponentsModal(false)}
          id={currentComponent}
          allComponents={allComponents}
          mode="edit"
          sampleEdit={true}
        />
      )}
    </div>
  );
};

export default ProductsModal;
