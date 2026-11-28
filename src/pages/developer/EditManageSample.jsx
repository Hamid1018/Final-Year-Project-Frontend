import {
  Autocomplete,
  TextField,
  Checkbox,
  Typography,
  FormControlLabel,
} from "@mui/material";
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import apiClient from "../../api/apiClient";
import { extractErrorMessage, formatDate } from "../../modules/helpers";
import { useNavigate, useParams } from "react-router-dom";
import LoadingOverlay from "../../mui/LoadingOverlay";
import * as Yup from "yup";
import ManageComponentModal from "../../components/modals/ManageComponentModal";

const EditManageSample = () => {
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [sampleEntry, setSampleEntry] = useState(null);
  const [selectedForm, setSelectedForm] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const [listOptionsByRef, setListOptionsByRef] = useState({});
  const [listLoadingByRef, setListLoadingByRef] = useState({});
  const [tableOptionsByName, setTableOptionsByName] = useState({});
  const [tableLoadingByName, setTableLoadingByName] = useState({});
  const [analyses, setAnalyses] = useState([]);
  const [showManageComponentsModal, setShowManageComponentsModal] =
    useState(false);
  const [currentComponent, setCurrentComponent] = useState(null);
  const [allComponents, setAllComponents] = useState([]);
  const { id } = useParams();
  const navigate = useNavigate();

  // Fetch sample entry by ID
  const fetchSampleEntry = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`sample-entries/${id}/`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setSampleEntry(response.data);
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Fetch sample form by form_id
  const fetchSampleForm = async (formId) => {
    setFormLoading(true);
    try {
      const response = await apiClient.get(`sample-forms/${formId}/`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setSelectedForm(response.data);
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      toast.error(errMsg);
    } finally {
      setFormLoading(false);
    }
  };

  // Fetch analyses
  const fetchAnalyses = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("analyses/?all=true");
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
      } else {
        setAnalyses(Array.isArray(response?.data) ? response.data : []);
      }
    } catch (error) {
      const errMsg =
        error?.message ||
        "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Fetch list values by list_ref
  const fetchListOptions = async (listRef) => {
    if (!listRef || listOptionsByRef[listRef]) return;
    setListLoadingByRef((prev) => ({ ...prev, [listRef]: true }));
    try {
      const response = await apiClient.get(`lists/${listRef}/?all=true`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
        setListOptionsByRef((prev) => ({ ...prev, [listRef]: [] }));
        return;
      }
      const options = Array.isArray(response?.data?.values)
        ? response.data.values.map((v) => ({ label: v.value, value: v.id }))
        : [];
      setListOptionsByRef((prev) => ({ ...prev, [listRef]: options }));
    } catch (error) {
      const errMsg = error ? error.message : "Failed to load list values";
      toast.error(errMsg);
      setListOptionsByRef((prev) => ({ ...prev, [listRef]: [] }));
    } finally {
      setListLoadingByRef((prev) => ({ ...prev, [listRef]: false }));
    }
  };

  // Fetch link to table values
  const fetchTableOptions = async (tableName) => {
    if (!tableName || tableOptionsByName[tableName]) return;
    setTableLoadingByName((prev) => ({ ...prev, [tableName]: true }));
    try {
      const response = await apiClient.post(`table-data/`, {
        table_name: tableName,
        all: true,
      });
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
        setTableOptionsByName((prev) => ({ ...prev, [tableName]: [] }));
        return;
      }
      const options = Array.isArray(response?.data?.data)
        ? response.data.data.map((v) => ({
            label: v.name || v.symbol || v.id,
            value: v.id,
          }))
        : [];
      setTableOptionsByName((prev) => ({ ...prev, [tableName]: options }));
    } catch (error) {
      toast.error(error?.message || "Failed to load table values");
      setTableOptionsByName((prev) => ({ ...prev, [tableName]: [] }));
    } finally {
      setTableLoadingByName((prev) => ({ ...prev, [tableName]: false }));
    }
  };

  // Fetch sample entry and analyses on component mount
  useEffect(() => {
    fetchSampleEntry();
    fetchAnalyses();
  }, [id]);

  // Fetch sample form when sample entry is loaded
  useEffect(() => {
    if (sampleEntry?.form_id) {
      fetchSampleForm(sampleEntry.form_id);
    }
  }, [sampleEntry]);

  // Initialize form values with sample entry data
  useEffect(() => {
    if (selectedForm && sampleEntry && Array.isArray(selectedForm.fields)) {
      const initValues = {
        analyses_data: Array.isArray(sampleEntry?.analyses_data)
          ? sampleEntry.analyses_data.map((ad) => ({
              analysis_id: ad.analysis_id,
              component_ids: Array.isArray(ad.component_ids)
                ? ad.component_ids
                : ad?.components?.map(item => item.id) || [],
              component_ids_record: ad?.components?.map(item => ({componentId:item.id, componentSampleId: item.sample_id})) || [],
            }))
          : [],
      };
      selectedForm.fields.forEach((f) => {
        const value = sampleEntry.data[f.field_name];
        if (f.field_property === "attachment") {
          initValues[f.id] = null; // Attachments are not pre-filled (user must re-upload)
        } else if (value !== undefined && value !== null) {
          if (f.field_property === "date") {
            // Convert ISO date to date format (YYYY-MM-DD)
            try {
              const date = new Date(value);
              const formattedDate = date.toISOString().slice(0, 10);
              initValues[f.id] = formattedDate;
            } catch {
              initValues[f.id] = "";
            }
          } else {
            initValues[f.id] = value;
          }
        } else {
          initValues[f.id] = f.field_property === "attachment" ? null : "";
        }
      });
      setFormValues(initValues);
      setFormErrors({});
    }
  }, [selectedForm, sampleEntry]);

  // Load list and link_to_table options
  useEffect(() => {
    if (!selectedForm || !Array.isArray(selectedForm.fields)) return;

    // Load list fields
    const uniqueRefs = Array.from(
      new Set(
        selectedForm.fields
          .filter((f) => f.field_property === "list" && f.list_ref)
          .map((f) => f.list_ref)
      )
    );
    uniqueRefs.forEach((ref) => {
      fetchListOptions(ref);
    });

    // Load link_to_table fields
    const uniqueTables = Array.from(
      new Set(
        selectedForm.fields
          .filter(
            (f) => f.field_property === "link_to_table" && f.link_to_table
          )
          .map((f) => f.link_to_table)
      )
    );
    uniqueTables.forEach((tbl) => {
      fetchTableOptions(tbl);
    });
  }, [selectedForm]);

  const handleFieldChange = (field, value) => {
    setFormValues((prev) => ({ ...prev, [field.id]: value }));
    setFormErrors((prev) => ({ ...prev, [field.id]: undefined }));
  };

  const handleAnalysesDataChange = (value) => {
    const newAnalysesData = value.map((v) => {
      const existing = formValues.analyses_data.find(
        (ad) => ad.analysis_id === v.id
      );
      return (
        existing || {
          analysis_id: v.id,
          component_ids: (v.components || []).map((component) => component.id),
        }
      );
    });
    setFormValues((prev) => ({ ...prev, analyses_data: newAnalysesData }));
    setFormErrors((prev) => ({ ...prev, analyses_data: undefined }));
  };

  const handleComponentsChange = (index, componentIds) => {
    const next = [...formValues.analyses_data];
    next[index].component_ids = componentIds;
    setFormValues((prev) => ({ ...prev, analyses_data: next }));
    setFormErrors((prev) => ({ ...prev, analyses_data: undefined }));
  };

  const renderField = (field) => {
    const commonProps = {
      fullWidth: true,
      label: field.field_name,
      required: !!field.required,
      error: Boolean(formErrors[field.id]),
      helperText: formErrors[field.id] || "",
    };

    switch (field.field_property) {
      case "text":
        return (
          <TextField
            {...commonProps}
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleFieldChange(field, e.target.value)}
          />
        );
      case "numeric":
        return (
          <TextField
            {...commonProps}
            type="number"
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleFieldChange(field, e.target.value)}
          />
        );
      case "date":
        return (
          <TextField
            {...commonProps}
            type="date"
            InputLabelProps={{ shrink: true }}
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleFieldChange(field, e.target.value)}
          />
        );
      case "list": {
        const options = Array.isArray(listOptionsByRef[field.list_ref])
          ? listOptionsByRef[field.list_ref]
          : [];
        const loading = !!listLoadingByRef[field.list_ref];
        const valueObj =
          options.find((o) => o.value === formValues[field.id]) || null;
        return (
          <Autocomplete
            options={options}
            value={valueObj}
            getOptionLabel={(option) => option?.label || ""}
            isOptionEqualToValue={(opt, val) => opt.value === val.value}
            fullWidth
            loading={loading}
            onChange={(e, opt) =>
              handleFieldChange(field, opt ? opt.value : "")
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label={field.field_name}
                required={!!field.required}
                error={Boolean(formErrors[field.id])}
                helperText={formErrors[field.id] || ""}
              />
            )}
          />
        );
      }
      case "link_to_table": {
        const options = Array.isArray(tableOptionsByName[field.link_to_table])
          ? tableOptionsByName[field.link_to_table]
          : [];
        const loading = !!tableLoadingByName[field.link_to_table];
        const valueObj =
          options.find((o) => o.value === formValues[field.id]) || null;
        return (
          <Autocomplete
            options={options}
            value={valueObj}
            getOptionLabel={(option) => option?.label || ""}
            isOptionEqualToValue={(opt, val) => opt.value === val.value}
            fullWidth
            loading={loading}
            onChange={(e, opt) =>
              handleFieldChange(field, opt ? opt.value : "")
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label={field.field_name}
                required={!!field.required}
                error={Boolean(formErrors[field.id])}
                helperText={formErrors[field.id] || ""}
              />
            )}
          />
        );
      }
      case "attachment":
        return (
          <TextField
            {...commonProps}
            type="file"
            InputLabelProps={{ shrink: true }}
            onChange={(e) =>
              handleFieldChange(
                field,
                e.target.files && e.target.files[0] ? e.target.files[0] : null
              )
            }
          />
        );
      default:
        return (
          <TextField
            {...commonProps}
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleFieldChange(field, e.target.value)}
          />
        );
    }
  };

  const analysesDataValidation = Yup.array().of(
    Yup.object().shape({
      analysis_id: Yup.number().required("Analysis ID is required"),
      component_ids: Yup.array()
        .of(Yup.number())
        .min(1, "Select at least one component"),
    })
  );

  const validationSchema = Yup.object().shape({
    analyses_data: analysesDataValidation,
  });

  const validateAnalysesData = (analyses_data) => {
    try {
      validationSchema.validateSync({ analyses_data });
      return null;
    } catch (error) {
      return error.message;
    }
  };

  const handleSubmit = async () => {
    if (!selectedForm) {
      toast.error("Sample form not loaded");
      return;
    }
    const errors = {};
    (selectedForm.fields || []).forEach((f) => {
      const val = formValues[f.id];
      const isEmpty =
        f.field_property === "attachment"
          ? !val
          : val === "" || val === null || typeof val === "undefined";
      if (f.required && isEmpty) {
        errors[f.id] = "This field is required";
      }
    });
    const analysesDataError = validateAnalysesData(
      formValues.analyses_data || []
    );
    if (analysesDataError) {
      errors.analyses_data = analysesDataError;
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill all required fields");
      return;
    }

    // Build FormData
    const formData = new FormData();

    // Add sample detail fields
    formData.append("retaining_sample_location", sampleEntry?.retaining_sample_location || "");

    (selectedForm.fields || []).forEach((f) => {
      const raw = formValues[f.id];
      if (raw === null || typeof raw === "undefined" || raw === "") return;

      switch (f.field_property) {
        case "date": {
          formData.append(`data[${f.field_name}]`, raw);
          break;
        }
        case "numeric": {
          const n = Number(raw);
          formData.append(
            `data[${f.field_name}]`,
            Number.isFinite(n) ? n : raw
          );
          break;
        }
        case "list":
        case "link_to_table": {
          const maybeN = Number(raw);
          formData.append(
            `data[${f.field_name}]`,
            raw !== "" && !Number.isNaN(maybeN) ? maybeN : raw
          );
          break;
        }
        case "attachment": {
          formData.append(`data[${f.field_name}]`, raw);
          break;
        }
        case "text":
        default:
          formData.append(`data[${f.field_name}]`, raw);
      }
    });

    // Add analyses_data as top-level field
    if (Array.isArray(formValues.analyses_data)) {
      formData.append(
        "analyses_data",
        JSON.stringify(formValues.analyses_data)
      );
    }

    try {
      setSubmitLoading(true);

      const response = await apiClient.patch(`sample-entries/${id}/`, formData);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      toast.success("Sample updated successfully");
    } catch (error) {
      toast.error(error?.message || "Update failed");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <>
      <div className="flex justify-between flex-wrap py-3 border-b-[0.5px] border-[#CDCDCD]">
        <div className="mb-2">
          <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
            Manage Sample Form
          </h1>
          {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
            Update sample form details.
          </p> */}
        </div>
      </div>
      {sampleEntry && (
        <div className="bg_primary text-white p-4 rounded-xl mt-4">
          <h2 className="font-tt-chocolates font-semibold text-lg mb-3">
            Sample Form Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-tt-chocolates font-medium">
                Sample Form:
              </span>
              <span className="ml-2 font-tt-chocolates">
                {sampleEntry.form_name}
              </span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">Sample ID:</span>
              <span className="ml-2 font-tt-chocolates capitalize">{id}</span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">Sample Text ID:</span>
              <span className="ml-2 font-tt-chocolates capitalize">{sampleEntry?.sample_text_id}</span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">Logged By:</span>
              <span className="ml-2 font-tt-chocolates">
                {sampleEntry.logged_by_name}
              </span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">
                Logged Date:
              </span>
              <span className="ml-2 font-tt-chocolates">
                {formatDate(sampleEntry.created_at, "MMM DD, YYYY hh:mm A")}
              </span>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white p-3 rounded-2xl mt-4">
        {(loading || formLoading) && <LoadingOverlay />}
        {selectedForm && (
          <div className="grid grid-cols-2 gap-4 p-2">
            
            <div className="col-span-2 sm:col-span-1">
              <TextField
                fullWidth
                label="Retaining Sample Location"
                value={sampleEntry?.retaining_sample_location || ""}
                onChange={(e) => setSampleEntry(prev => ({ ...prev, retaining_sample_location: e.target.value }))}
              />
            </div>
            <hr className="col-span-2" />
            {/* Form Fields */}
            {(selectedForm.fields || [])
              .slice()
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map((field) => (
                <div key={field.id} className="col-span-2 sm:col-span-1">
                  {renderField(field)}
                </div>
              ))}
            <hr className="col-span-2" />
            <h3 className="text_primary text-2xl font-medium mt-3 col-span-2">
              Analyses / Components
            </h3>
            {/* Analyses Selection */}
            <div className="col-span-2">
              <Autocomplete
                options={analyses || []}
                multiple
                disableCloseOnSelect
                fullWidth
                value={(analyses || []).filter((a) =>
                  formValues.analyses_data?.some(
                    (ad) => ad.analysis_id === a.id
                  )
                )}
                onChange={(e, value) => handleAnalysesDataChange(value)}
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
                    error={Boolean(formErrors.analyses_data)}
                    helperText={
                      formErrors.analyses_data
                        ? typeof formErrors.analyses_data === "string"
                          ? formErrors.analyses_data
                          : "Please select at least one analysis with components"
                        : ""
                    }
                  />
                )}
              />
            </div>
            {/* Selected Analyses with Components */}
            {formValues?.analyses_data?.length > 0 ? (
              <Typography variant="h6" className="text_primary col-span-2">
                Selected Analyses
              </Typography>
            ) : null}
            <div className="col-span-2">
              <div className="grid lg:grid-cols-2 grid-cols-1 gap-4">
              {formValues?.analyses_data?.map((ad, index) => {
                const analysis = analyses?.find((a) => a?.id === ad?.analysis_id);
                const sampleComponents = sampleEntry?.analyses_data?.find((sc) => sc?.analysis_id === sc?.analysis_id)?.components;
                const components = analysis?.components || [];

                // Map: componentId -> sampleId
                const recordMap = Object.fromEntries(
                  (ad.component_ids_record ?? []).map(r => [
                    r?.componentId,
                    r?.componentSampleId,
                  ])
                );

              // Map: componentId -> sampleComponent (for name)
                const sampleComponentMap = Object.fromEntries(
                  (sampleComponents ?? []).map(sc => [sc?.id, sc])
                );
                const enrichedComponents = components?.map(comp => ({
                  ...comp,
                  sample_id: recordMap[comp?.id] ?? null,
                  name: sampleComponentMap[comp?.id]?.name ?? comp?.name,
                }));
                // All selected component IDs for this analysis
                const selectedComponentIds = ad.component_ids || [];

                return (
                  <div
                    key={ad.analysis_id}
                    className="border p-4 rounded mb-3 bg_secondary"
                  >
                    <Typography variant="subtitle1" className="mb-2">
                      {analysis?.name || "Loading..."}
                    </Typography>

                    {/* ✅ Checkbox + Name + Manage button in one row */}
                    {enrichedComponents?.length > 0 ? <div className="border !border-gray-400 p-4 rounded-md">
                      {enrichedComponents.map((c) => {
                        const isChecked = selectedComponentIds.includes(c.id);

                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between mb-2"
                          >
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={isChecked}
                                  onChange={(e) => {
                                    let newSelected;
                                    if (e.target.checked) {
                                      newSelected = [
                                        ...selectedComponentIds,
                                        c.id,
                                      ];
                                    } else {
                                      newSelected = selectedComponentIds.filter(
                                        (id) => id !== c.id
                                      );
                                    }
                                    handleComponentsChange(index, newSelected);
                                  }}
                                />
                              }
                              label={c.name}
                            />

                            {/* Show Manage only if selected */}
                            {isChecked && (
                              <button
                                className="btn btn_success"
                                onClick={() => {
                                  if(!c.sample_id) return toast.warning("Please update sample to manage component.");
                                  setShowManageComponentsModal(true);
                                  setCurrentComponent(c.sample_id);
                                  setAllComponents(
                                    enrichedComponents.filter((comp) =>
                                      selectedComponentIds.includes(comp.id)
                                    )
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
                  :
                  <div className="text-center text-xl">Components not available</div>  
                  }
                  </div>
                );
              })}
              </div>
            </div>
          </div>
        )}
        <div className="flex justify-end gap-4">
          <button
            className="btn btn_primary !px-8"
            onClick={handleSubmit}
            disabled={submitLoading || loading}
          >
            {submitLoading ? "Updating..." : "Update"}
          </button>
          <button className="btn btn_danger" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </div>
      {showManageComponentsModal && (
        <ManageComponentModal
          show={showManageComponentsModal}
          onHide={() => {
            setShowManageComponentsModal(false);
            setCurrentComponent(null);
            fetchSampleEntry();
          }}
          id={currentComponent}
          allComponents={allComponents}
          sampleEdit={true}
        />
      )}
    </>
  );
};

export default EditManageSample;
