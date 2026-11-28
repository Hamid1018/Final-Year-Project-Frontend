import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Button,
  Typography,
  IconButton,
  Checkbox,
  FormControlLabel,
  CircularProgress,
} from "@mui/material";
import { toast } from "react-toastify";
import { FaCloudUploadAlt, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import ManageComponentModal from "./ManageComponentModal";

const AnalysisModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // lookups
  const [userGroups, setUserGroups] = useState([]);
  const [testMethods, setTestMethods] = useState([]);
  const [preparations, setPreparations] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [instruments, setInstruments] = useState([]);

  // attachments
  const [dragging, setDragging] = useState(false);
  const [attachmentUrls, setAttachmentUrls] = useState([]); // Store API-returned URLs

  // components (local list)
  const [components, setComponents] = useState([]);

  // manage component modal
  const [showManageComponent, setShowManageComponent] = useState(false);
  const [editingComponentIndex, setEditingComponentIndex] = useState(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };
  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length) {
      await uploadFiles(files);
    } else {
      toast.warning("Invalid file drop.");
    }
  };
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) {
      await uploadFiles(files);
    }
  };

const uploadFiles = async (files) => {
  setLoading(true);
  try {
    const formData = new FormData();
    
    // Append all files to the formData
    files.forEach((file) => {
      formData.append("files", file);
    });
    
    // Make a single request with all files
    const response = await apiClient.post("attachments/", formData);
    
    if (!response.ok) {
      throw new Error(extractErrorMessage(response?.data));
    }
    
    // Handle the response (adjust based on your API response structure)
    const result = response.data;
    const newUrls = result.attachment_urls 
      ? result.attachment_urls 
      : Array.isArray(result) 
        ? result.map(item => item.url) 
        : [];
    
    
    const newAttachments = newUrls.map((url, index) => ({
      id: Date.now() + index,
      name: files[index].name,
      url: url,
      isNew: true
    }));

    setAttachmentUrls(prev => [...prev, ...newAttachments]);

  } catch (err) {
    toast.error(err?.message || "Failed to upload files");
  } finally {
    setLoading(false);
  }
};

  const removeAttachment = (idx) => {
    setAttachmentUrls(prev => prev.filter((_, i) => i !== idx));
  };

  const fetchLookups = async () => {
    setLoading(true);
    try {
      const [ugRes, tmRes, prepRes, trainingsRes, instRes] = await Promise.all([
        apiClient.get("user-groups/?all=true"),
        apiClient.get("test-methods/?all=true"),
        apiClient.get("nicotine-assay/?all=true"),
        apiClient.get("trainings/?all=true"),
        apiClient.get("instruments/?all=true"),
      ]);

      if (ugRes.ok) setUserGroups(Array.isArray(ugRes.data) ? ugRes.data : []);
      else toast.error(extractErrorMessage(ugRes?.data));

      if (tmRes.ok) setTestMethods(Array.isArray(tmRes.data) ? tmRes.data : []);
      else toast.error(extractErrorMessage(tmRes?.data));

      if (prepRes.ok) setPreparations(Array.isArray(prepRes.data) ? prepRes.data : []);
      else toast.error(extractErrorMessage(prepRes?.data));

      if (trainingsRes.ok) setTrainings(Array.isArray(trainingsRes.data?.results) ? trainingsRes.data.results : Array.isArray(trainingsRes.data) ? trainingsRes.data : []);
      else toast.error(extractErrorMessage(trainingsRes?.data));

      if (instRes.ok) setInstruments(Array.isArray(instRes.data?.results) ? instRes.data.results : Array.isArray(instRes.data) ? instRes.data : []);
      else toast.error(extractErrorMessage(instRes?.data));
    } catch (err) {
      toast.error(err?.message || "Failed to load lookups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!show) return;
    fetchLookups();
  }, [show]);

  // prefill for edit
  useEffect(() => {
    if (!show) return;
    if (modalMode === "edit" && data) {
      // Prefill components array (normalize)
      const comps = Array.isArray(data.components)
        ? data.components.map((c) => ({
            id: c?.id,
            name: c?.name || "",
            type: c?.type || "Text",
            unit_id: c?.unit_id ?? "",
            unit: c?.unit,
            spec_limits: Array.isArray(c?.spec_limits) ? c.spec_limits : [],
            description: c?.description || "",
            optional: !!c?.optional,
            calculated: !!c?.calculated,
            acceptance_criteria: c?.acceptance_criteria || "",
            minimum: c?.minimum ?? "",
            maximum: c?.maximum ?? "",
            rounding: c?.rounding ?? "",
            decimal_places: c?.decimal_places ?? "",
            list_id: c?.list_id ?? "",
            listname: c?.listname,
            function_id: c?.function?.id ?? c?.function_id ?? "",
            parameters: Array.isArray(c?.parameters)
              ? c.parameters.map((p) => ({
                  parameter: p?.parameter,
                  component:
                    typeof p?.component === "object" && p?.component !== null
                      ? p.component.id ?? p.component.name
                      : p?.component ?? "",
                }))
              : [],
          }))
        : [];
      setComponents(comps);
      // Prefill attachment URLs if available
      const apiAttachments = (data?.attachments || []).map(a => ({
        id: a.id,
        name: a.file.split("/").pop(), // extract filename
        url: a.url || a.file,
        isNew: false
      }));

      setAttachmentUrls(apiAttachments);

      // Prefill trainings if available
      if (data?.trainings && Array.isArray(data.trainings)) {
        formik.setFieldValue("trainings", data.trainings);
      }
      // Prefill instruments if available
      if (data?.instruments && Array.isArray(data.instruments)) {
        formik.setFieldValue("instrument_ids", data.instruments.map((i) => i.id));
      }
    } else {
      setComponents([]);
      setAttachmentUrls([]);
    }
  }, [show, modalMode, data?.id]);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    alias_name: Yup.string().nullable(),
    // type: Yup.string().required("Type is required"),
    // price: Yup.number().typeError("Price must be a number").nullable(),
    description: Yup.string().nullable(),
    // test_method_id: Yup.number().required("Test method is required"),
    user_groups_ids: Yup.array().of(Yup.number()).min(1, "Select at least one user group"),
    prep_flag: Yup.boolean(),
    instrument_ids: Yup.array().of(Yup.number()).nullable(),
    trainings: Yup.array().of(Yup.number()).nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      alias_name: data?.alias_name || "",
      type: data?.type || "",
      // price: data?.price ?? "",
      description: data?.description || "",
      test_method_id: data?.test_method?.id ?? data?.test_method_id ?? "",
      user_groups_ids: Array.isArray(data?.user_groups)
        ? data.user_groups.map((g) => g.id)
        : Array.isArray(data?.user_groups_ids)
        ? data.user_groups_ids
        : [],
      prep_flag: !!data?.prep_flag,
      trainings: Array.isArray(data?.trainings) ? data.trainings : [],
      instrument_ids: Array.isArray(data?.instruments)
        ? data.instruments.map((i) => i.id)
        : Array.isArray(data?.instrument_ids)
        ? data.instrument_ids
        : [],
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setSaving(true);

        // Build JSON payload for analysis (without components)
        const analysisPayload = {
          name: values.name,
          alias_name: values.alias_name || undefined,
          type: values?.type || undefined,
          // price: values.price === "" ? undefined : Number(values.price),
          description: values.description || "",
          test_method_id: values?.test_method_id || undefined,
          user_groups_ids: values.user_groups_ids || [],
          prep_flag: !!values.prep_flag,
          trainings: values.trainings || [],
          instrument_ids: values.instrument_ids || [],
          attachment_urls: (attachmentUrls || []).map((a) => (typeof a === "string" ? a : a.url)).filter(Boolean),
          component_ids: components.map((c) => c.id).filter(Boolean),
        };

        let analysisResponse;
        if (modalMode === "add") {
          analysisResponse = await apiClient.post("analyses/", analysisPayload);
        } else {
          analysisResponse = await apiClient.patch(`analyses/${data?.id}/`, analysisPayload);
        }

        if (!analysisResponse.ok) {
          toast.error(extractErrorMessage(analysisResponse?.data));
          return;
        }

        toast.success(`Analysis ${modalMode === "add" ? "added" : "updated"} successfully`);
        fetchData && fetchData();
        onHide && onHide();
      } catch (err) {
        toast.error(err?.message || "Unexpected error");
      } finally {
        setSaving(false);
      }
    },
  });

  const componentOptionsForMapping = useMemo(() => {
    return (components || []).map((c, idx) => ({ label: c.name || `Comp ${idx + 1}`, value: c.id ?? c.name }));
  }, [components]);

  const openAddComponent = () => {
    setEditingComponentIndex(null);
    setShowManageComponent(true);
  };

  const openEditComponent = (idx) => {
    setEditingComponentIndex(idx);
    setShowManageComponent(true);
  };

  const onSaveLocalComponent = (savedComponent) => {
    if (editingComponentIndex === null || editingComponentIndex === undefined) {
      setComponents((prev) => [...prev, savedComponent]);
    } else {
      setComponents((prev) => prev.map((c, i) => (i === editingComponentIndex ? { ...c, ...savedComponent } : c)));
    }
  };

  const removeComponent = async (idx) => {
    const component = components[idx];
  if (component?.id) {
    try {
      setLoading(true);
      const response = await apiClient.delete(`components/${component.id}/`);
      if (!response.ok) {
        throw new Error(extractErrorMessage(response?.data));
      }
      toast.success("Component deleted successfully");
    } catch (err) {
      toast.error(err?.message || "Failed to delete component");
      return;
    } finally {
      setLoading(false);
    }
  }
    setComponents((prev) => prev.filter((_, i) => i !== idx));
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[900px] min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}

        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add New Analysis" : "Edit Analysis"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={() => onHide && onHide()} />
        </div>

        <Box component="form" onSubmit={formik.handleSubmit} noValidate className="p-6">
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            <TextField
              className="sm:col-span-1 col-span-2"
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />

            <TextField
              className="sm:col-span-1 col-span-2"
              name="alias_name"
              label="Alias Name"
              variant="outlined"
              fullWidth
              value={formik.values.alias_name}
              onChange={formik.handleChange}
            />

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
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="User Groups"
                  variant="outlined"
                  fullWidth
                  error={formik.touched.user_groups_ids && Boolean(formik.errors.user_groups_ids)}
                  helperText={formik.touched.user_groups_ids && formik.errors.user_groups_ids}
                />
              )}
            />

            <TextField
              className="sm:col-span-1 col-span-2"
              name="type"
              label="Type"
              variant="outlined"
              fullWidth
              value={formik.values?.type || ""}
              onChange={formik.handleChange}
              error={formik.touched?.type && Boolean(formik.errors?.type)}
              helperText={formik.touched?.type && formik.errors?.type}
            />

            {/* <TextField
              className="sm:col-span-1 col-span-2"
              name="price"
              label="Price"
              variant="outlined"
              fullWidth
              value={formik.values.price}
              onChange={formik.handleChange}
              error={formik.touched.price && Boolean(formik.errors.price)}
              helperText={formik.touched.price && formik.errors.price}
            /> */}

            <Autocomplete
              className="sm:col-span-1 col-span-2"
              options={(testMethods || []).map((tm) => ({ label: tm.name, value: tm.id }))}
              value={(testMethods || [])
                .map((tm) => ({ label: tm.name, value: tm.id }))
                .find((opt) => opt.value === formik.values?.test_method_id) || null}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, value) => formik.setFieldValue("test_method_id", value ? value.value : "")}
              renderInput={(params) => (
                <TextField {...params} label="Test Method" variant="outlined"
                error={formik.touched?.test_method_id && Boolean(formik.errors?.test_method_id)}
              helperText={formik.touched?.test_method_id && formik.errors?.test_method_id}
                />
              )}
            />

            <Autocomplete
              className="sm:col-span-1 col-span-2"
              multiple
              options={(trainings || []).map((t) => ({ label: t.training_id || `Training ${t.id}`, value: t.id }))}
              value={(trainings || [])
                .map((t) => ({ label: t.training_id || `Training ${t.id}`, value: t.id }))
                .filter((opt) => (formik.values.trainings || []).includes(opt.value))}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, values) =>
                formik.setFieldValue(
                  "trainings",
                  (values || []).map((v) => v.value)
                )
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Trainings"
                  variant="outlined"
                  fullWidth
                  error={formik.touched.trainings && Boolean(formik.errors.trainings)}
                  helperText={formik.touched.trainings && formik.errors.trainings}
                />
              )}
            />

            <Autocomplete
              className="sm:col-span-1 col-span-2"
              multiple
              options={(instruments || []).map((i) => ({ label: i.model_no, value: i.id }))}
              value={(instruments || [])
                .map((i) => ({ label: i.model_no, value: i.id }))
                .filter((opt) => (formik.values.instrument_ids || []).includes(opt.value))}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, values) =>
                formik.setFieldValue(
                  "instrument_ids",
                  (values || []).map((v) => v.value)
                )
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Instruments"
                  variant="outlined"
                  fullWidth
                  error={formik.touched.instrument_ids && Boolean(formik.errors.instrument_ids)}
                  helperText={formik.touched.instrument_ids && formik.errors.instrument_ids}
                />
              )}
            />

            <FormControlLabel
              className="sm:col-span-1 col-span-2"
              control={
                <Checkbox
                  name="prep_flag"
                  checked={!!formik.values.prep_flag}
                  onChange={(e) => formik.setFieldValue("prep_flag", e.target.checked)}
                />
              }
              label="Prep"
            />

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

            <Box
              className="my-2 p-3 rounded-3xl flex flex-col gap-3 justify-center items-center col-span-2"
              sx={{
                border: dragging ? "2px solid #5c6bc0" : "1px dashed #c3cae9",
                backgroundColor: dragging ? "#e8eaf6" : "transparent",
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Typography>Drop files here to upload</Typography>
              <input type="file" multiple hidden id="analysis_files" onChange={handleFileChange} />
              <label htmlFor="analysis_files" className="cursor_pointer">
                <FaCloudUploadAlt className="text-6xl" />
              </label>
              <hr />
              {attachmentUrls.length > 0 && (
                <div className="w-full bg-gray-200 p-3 rounded-2xl">
                  {attachmentUrls.map((file, idx) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between text-sm py-2 border-b !border-[var(--primary-color)]"
                    >
                      <span
                        className="cursor-pointer hover:underline"
                        onClick={() => window.open(file.url, "_blank")}
                      >
                        📎 {file.name}
                      </span>

                      <IconButton
                        className="bg_danger"
                        size="small"
                        onClick={() => removeAttachment(idx)}
                      >
                        <FaTrash />
                      </IconButton>
                    </div>
                  ))}
                </div>
              )}
            </Box>
            <Typography className="text_primary text-xl col-span-2">Components</Typography>
            <div className="col-span-2">
              <div className="overflow-auto border rounded">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-left p-2">Name</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-left p-2">Unit</th>
                      <th className="text-left p-2">Calculated</th>
                      <th className="text-left p-2">Acceptance Criteria</th>
                      <th className="text-left p-2">Optional</th>
                      <th className="text-left p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(components || []).length === 0 ? (
                      <tr>
                        <td className="p-3 text-center" colSpan={6}>No components added</td>
                      </tr>
                    ) : (
                      components.map((c, idx) => (
                        <tr key={idx} className="border-t">
                          <td className="p-2">{c.name}</td>
                          <td className="p-2">{c?.type || "-"}</td>
                          <td className="p-2">{c.unit || "-"}</td>
                          <td className="p-2">{c.calculated ? "Yes" : "No"}</td>
                          <td className="p-2">{c.acceptance_criteria || "-"}</td>
                          <td className="p-2">
                            <Checkbox checked={!!c.optional} disabled size="small" />
                          </td>
                          <td className="p-2">
                            <div className="flex gap-2">
                              <Button size="small" variant="outlined" startIcon={<FaEdit />} onClick={() => openEditComponent(idx)}>
                                Edit
                              </Button>
                              <Button size="small" color="error" variant="outlined" startIcon={<FaTrash />} onClick={() => removeComponent(idx)}>
                                Remove
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="mt-2">
                <Button onClick={openAddComponent} variant="outlined" startIcon={<FaPlus />} color="primary">
                  Add Component
                </Button>
              </div>
            </div>
          </div>

          <Box mt={2} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={() => onHide && onHide()}>
              Cancel
            </button>
            <button className="btn_primary" type="submit" disabled={saving}>
              {saving ? <CircularProgress color="white" size={24} /> : "Submit"}
            </button>
          </Box>
        </Box>
        {showManageComponent && (
          <ManageComponentModal
            show={showManageComponent}
            onHide={() => setShowManageComponent(false)}
            mode="api"
            initialLocalValues={
              editingComponentIndex !== null && editingComponentIndex !== undefined
                ? components[editingComponentIndex]
                : null
            }
            allComponents={componentOptionsForMapping}
            onSave={onSaveLocalComponent}
          />
        )}
      </div>
    </div>
  );
};

export default AnalysisModal;