import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  Button,
  CircularProgress,
  IconButton,
} from "@mui/material";
import { FaPlus, FaTrash } from "react-icons/fa";
import { RxCross1 } from "react-icons/rx";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { LuRefreshCcw } from "react-icons/lu";
import { useParams } from "react-router-dom";

const EditManageRequest = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(null);
  const [requestForms, setRequestForms] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requestValues, setRequestValues] = useState({});
  const [requestErrors, setRequestErrors] = useState({});
  const [samples, setSamples] = useState([]);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [listOptionsByRef, setListOptionsByRef] = useState({});
  const [listLoadingByRef, setListLoadingByRef] = useState({});
  const [tableOptionsByName, setTableOptionsByName] = useState({});
  const [tableLoadingByName, setTableLoadingByName] = useState({});

  const fetchRequestEntry = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`request-entries/${id}/`);
      if (!response.ok) {
        toast.error(
          response?.problem === "NETWORK_ERROR"
            ? "Please check your network connection"
            : extractErrorMessage(response?.data)
        );
        setFormData(null);
        return;
      }
      const entry = response.data;
      setFormData(entry);
      // Set selected request
      setSelectedRequest({
        label: entry?.form_name,
        value: entry?.form_id,
      });
      // Set request form values
      setRequestValues(entry?.data?.request_form);
      // Set sample forms
      const sampleForms = entry?.data?.sample_forms?.map((sf, index) => ({
        key: Date.now() + index,
        selectedIdx: index % 2, // Assuming two sample forms as per response
        values: sf,
        errors: {},
      }));
      setSamples(sampleForms);
    } catch (error) {
      toast.error(error?.message || "Failed to fetch request entry");
      setFormData(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchRequestForms = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("request-forms/?all=true");
      if (!response.ok) {
        toast.error(
          response?.problem === "NETWORK_ERROR"
            ? "Please check your network connection"
            : extractErrorMessage(response?.data)
        );
        return;
      }
      setRequestForms(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      toast.error(error?.message || "Failed to fetch request forms");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequestEntry();
    fetchRequestForms();
  }, []);

  // Fetch form details when selectedRequest changes
  useEffect(() => {
    if (selectedRequest?.value) {
      const fetchFormDetails = async () => {
        try {
          const response = await apiClient.get(`request-forms/${selectedRequest.value}/`);
          if (!response.ok) {
            toast.error(
              response?.problem === "NETWORK_ERROR"
                ? "Please check your network connection"
                : extractErrorMessage(response?.data)
            );
            return;
          }
          const formData = response.data;
          setRequestForms((prev) =>
            prev.map((rf) => (rf.id === formData.id ? formData : rf))
          );
        } catch (error) {
          toast.error(error?.message || "Failed to fetch form details");
        }
      };
      fetchFormDetails();
    }
  }, [selectedRequest]);

  // Initialize request values when selected request changes
  useEffect(() => {
    if (selectedRequest?.value) {
      const selectedForm = requestForms.find((rf) => rf.id === selectedRequest.value);
      if (selectedForm && Array.isArray(selectedForm.fields)) {
        const initValues = {};
        selectedForm.fields.forEach((f) => {
          initValues[f.field_name] = (requestValues && typeof requestValues === 'object' && requestValues[f.field_name] !== undefined)
            ? requestValues[f.field_name]
            : getDefaultValue(f);
        });
        setRequestValues(initValues);
        setRequestErrors({});
      }
    } else {
      setRequestValues({});
      setRequestErrors({});
      setSamples([]);
    }
  }, [selectedRequest, requestForms]);

  // Fetch all necessary list and table options when selected request changes
  useEffect(() => {
    if (!selectedRequest?.value) return;
    const selectedForm = requestForms.find((rf) => rf.id === selectedRequest.value);
    if (!selectedForm) return;

    // Collect all fields: request + all sample forms
    const allFields = [
      ...(selectedForm.fields || []),
      ...selectedForm.sample_form.flatMap((sf) => sf.fields || []),
    ];

    // Unique list_refs
    const uniqueRefs = Array.from(
      new Set(
        allFields
          .filter((f) => f.field_property === "list" && f.list_ref)
          .map((f) => f.list_ref)
      )
    );
    uniqueRefs.forEach(fetchListOptions);

    // Unique link_to_tables
    const uniqueTables = Array.from(
      new Set(
        allFields
          .filter((f) => f.field_property === "link_to_table" && f.link_to_table)
          .map((f) => f.link_to_table)
      )
    );
    uniqueTables.forEach(fetchTableOptions);
  }, [selectedRequest, requestForms]);

  const fetchListOptions = async (listRef) => {
    if (!listRef || listOptionsByRef[listRef]) return;
    setListLoadingByRef((prev) => ({ ...prev, [listRef]: true }));
    try {
      const response = await apiClient.get(`lists/${listRef}/?all=true`);
      if (!response.ok) {
        toast.error(
          response?.problem === "NETWORK_ERROR"
            ? "Please check your network connection"
            : extractErrorMessage(response?.data)
        );
        setListOptionsByRef((prev) => ({ ...prev, [listRef]: [] }));
        return;
      }
      const options = Array.isArray(response?.data?.values)
        ? response.data.values.map((v) => ({ label: v.value, value: v.id }))
        : [];
      setListOptionsByRef((prev) => ({ ...prev, [listRef]: options }));
    } catch (error) {
      toast.error(error?.message || "Failed to load list options");
      setListOptionsByRef((prev) => ({ ...prev, [listRef]: [] }));
    } finally {
      setListLoadingByRef((prev) => ({ ...prev, [listRef]: false }));
    }
  };

  const fetchTableOptions = async (tableName) => {
    if (!tableName || tableOptionsByName[tableName]) return;
    setTableLoadingByName((prev) => ({ ...prev, [tableName]: true }));
    try {
      const response = await apiClient.post(`table-data/`, { table_name: tableName, all: true });
      if (!response.ok) {
        toast.error(
          response?.problem === "NETWORK_ERROR"
            ? "Please check your network connection"
            : extractErrorMessage(response?.data)
        );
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
      toast.error(error?.message || "Failed to load table options");
      setTableOptionsByName((prev) => ({ ...prev, [tableName]: [] }));
    } finally {
      setTableLoadingByName((prev) => ({ ...prev, [tableName]: false }));
    }
  };

  const getDefaultValue = (field) => {
    if (field.field_property === "attachment") return [];
    return "";
  };

  const handleRequestChange = (fieldName, value) => {
    setRequestValues((prev) => ({ ...prev, [fieldName]: value }));
    setRequestErrors((prev) => ({ ...prev, [fieldName]: undefined }));
  };

  const addSample = () => {
    const newKey = Date.now();
    setSamples((prev) => [
      ...prev,
      { key: newKey, selectedIdx: null, values: {}, errors: {} },
    ]);
  };

  const removeSample = (index) => {
    setSamples((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSampleSelect = (index, selectedIdx) => {
    const selectedForm = requestForms.find((rf) => rf.id === selectedRequest.value);
    const sf = selectedForm?.sample_form[selectedIdx];
    const initValues = {};
    (sf?.fields || []).forEach((f) => {
      initValues[f.field_name] = getDefaultValue(f);
    });
    const newSamples = [...samples];
    newSamples[index].selectedIdx = selectedIdx;
    newSamples[index].values = initValues;
    newSamples[index].errors = {};
    setSamples(newSamples);
  };

  const handleSampleChange = (sampleIndex, fieldName, value) => {
    const newSamples = [...samples];
    newSamples[sampleIndex].values[fieldName] = value;
    newSamples[sampleIndex].errors[fieldName] = undefined;
    setSamples(newSamples);
  };

  const uploadFiles = async (files, isRequestField) => {
    if (!files || files.length === 0) return [];
    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append("files", file);
      });
      const endpoint = isRequestField ? "request-attachments/" : "sample-attachments/";
      const response = await apiClient.post(endpoint, formData);
      if (!response.ok) {
        throw new Error(extractErrorMessage(response?.data));
      }
      const result = response.data;
      return result.attachment_urls
        ? result.attachment_urls
        : Array.isArray(result)
        ? result.map((item) => item.url)
        : [];
    } catch (err) {
      toast.error(err?.message || "Failed to upload files");
      return [];
    }
  };

  const renderField = (field, value, onChange, error, helperText, isAttachmentMultiple = true, isRequestField = false) => {
    const commonProps = {
      fullWidth: true,
      label: field?.field_name,
      required: !!field?.required,
      error: !!error,
      helperText: helperText || "",
    };

    switch (field?.field_property) {
      case "text":
        return (
          <TextField
            {...commonProps}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      case "date_time":
        return (
          <TextField
            {...commonProps}
            type="datetime-local"
            InputLabelProps={{ shrink: true }}
            value={value ? new Date(value).toISOString().slice(0, 16) : ""}
            onChange={(e) => onChange(e.target.value)}
          />
        );
      case "list": {
        let options = [];
        let loading = false;
        if (field?.list_ref) {
          options = listOptionsByRef[field?.list_ref] || [];
          loading = !!listLoadingByRef[field?.list_ref];
        }
        const selected = options?.find((o) => o.value === (Array.isArray(value) ? value[0] : value)) || null;
        return (
          <Autocomplete
            options={options}
            value={selected}
            getOptionLabel={(option) => option.label || ""}
            isOptionEqualToValue={(opt, val) => opt.value === val.value}
            loading={loading}
            onChange={(e, opt) => onChange(opt ? opt.value : null)}
            renderInput={(params) => (
              <TextField
                {...params}
                {...commonProps}
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {loading ? <CircularProgress color="inherit" size={20} /> : null}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                }}
              />
            )}
          />
        );
      }
      case "attachment":
        return (
          <Box>
            {/* {Array.isArray(value) &&
              value.map((attachment, i) => (
                <Box key={i} display="flex" alignItems="center" mb={1}>
                  <Typography variant="body2">{attachment.url}</Typography>
                  <IconButton
                    size="small"
                    onClick={() => {
                      const newValue = value.filter((_, idx) => idx !== i);
                      onChange(newValue);
                    }}
                  >
                    <RxCross1 />
                  </IconButton>
                </Box>
              ))} */}
            <TextField
              {...commonProps}
              type="file"
              InputLabelProps={{ shrink: true }}
              inputProps={{ multiple: isAttachmentMultiple }}
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) {
                  const newUrls = await uploadFiles(files, isRequestField);
                  onChange([...(value || []), ...newUrls]);
                }
              }}
            />
          </Box>
        );
      case "link_to_table":
        if (!field.link_to_table) return null;
        const tableOptions = tableOptionsByName[field.link_to_table] || [];
        const tableLoading = !!tableLoadingByName[field.link_to_table];
        const tableSelected = tableOptions.find((o) => o.value === value) || null;
        return (
          <Autocomplete
            options={tableOptions}
            value={tableSelected}
            getOptionLabel={(option) => option.label || ""}
            isOptionEqualToValue={(opt, val) => opt.value === val.value}
            loading={tableLoading}
            onChange={(e, opt) => onChange(opt ? opt.value : null)}
            renderInput={(params) => (
              <TextField
                {...params}
                {...commonProps}
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {tableLoading ? <CircularProgress color="inherit" size={20} /> : null}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                }}
              />
            )}
          />
        );
      default:
        return (
          <TextField
            {...commonProps}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
          />
        );
    }
  };

  const validate = () => {
    let hasErrors = false;
    const selectedForm = requestForms.find((rf) => rf.id === selectedRequest.value);
    const newRequestErrors = {};
    (selectedForm?.fields || []).forEach((f) => {
      const val = requestValues[f.field_name];
      const isEmpty =
        f.field_property === "attachment"
          ? !Array.isArray(val) || val.length === 0
          : val === "" || val === null || val === undefined;
      if (f.required && isEmpty) {
        newRequestErrors[f.field_name] = "This field is required";
        hasErrors = true;
      }
    });
    setRequestErrors(newRequestErrors);

    const newSamples = [...samples];
    newSamples.forEach((s, index) => {
      const errors = {};
      if (s.selectedIdx === null) {
        errors._select = "Please select a sample form";
        hasErrors = true;
      } else {
        const sf = selectedForm?.sample_form[s.selectedIdx];
        (sf?.fields || []).forEach((f) => {
          const val = s.values[f.field_name];
          const isEmpty =
            f.field_property === "attachment"
              ? !Array.isArray(val) || val.length === 0
              : val === "" || val === null || val === undefined;
          if (f.required && isEmpty) {
            errors[f.field_name] = "This field is required";
            hasErrors = true;
          }
        });
      }
      newSamples[index].errors = errors;
    });
    setSamples(newSamples);

    return !hasErrors;
  };

  const handleSubmit = async () => {
    if (!selectedRequest) {
      toast.error("Please select a request form");
      return;
    }
    if (!validate()) {
      toast.error("Please fill all required fields");
      return;
    }

    const selectedForm = requestForms.find((rf) => rf.id === selectedRequest.value);
    const payload = {
      request_form: {},
      sample_forms: [],
    };

    // Build request_form
    (selectedForm?.fields || []).forEach((f) => {
      let val = requestValues[f.field_name];
      if (val === null || val === undefined || (Array.isArray(val) && val.length === 0)) return;
      if (f.field_property === "date_time") {
        try {
          val = new Date(val).toISOString();
        } catch {}
      } else if (f.field_property === "list") {
        val = Array.isArray(val) ? val : [val];
      }
      payload.request_form[f.field_name] = val;
    });

    // Build sample_forms
    samples.forEach((s) => {
      const obj = {};
      const sf = selectedForm?.sample_form[s.selectedIdx];
      (sf?.fields || []).forEach((f) => {
        let val = s.values[f.field_name];
        if (val === null || val === undefined || (Array.isArray(val) && val.length === 0)) return;
        if (f.field_property === "date_time") {
          try {
            val = new Date(val).toISOString();
          } catch {}
        }
        obj[f.field_name] = val;
      });
      payload.sample_forms.push(obj);
    });

    try {
      setSubmitLoading(true);
      const response = await apiClient.patch(`request-entries/${id}/`, {
        data: payload,
      });
      if (!response.ok) {
        toast.error(
          response?.problem === "NETWORK_ERROR"
            ? "Please check your network connection"
            : extractErrorMessage(response?.data)
        );
        return;
      }
      toast.success("Request updated successfully");
    } catch (error) {
      toast.error(error?.message || "Update failed");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <>
      {loading && <LoadingOverlay />}
      <div className="flex justify-between flex-wrap py-3 border-b-[0.5px] border-[#CDCDCD]">
        <div>
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
              Edit Request
            </h1>
            {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
              Update your request and sample details.
            </p> */}
          </div>
        </div>
      </div>

      {formData && (
        <div className="bg_primary text-white p-4 rounded-xl mt-4">
          <h2 className="font-tt-chocolates font-semibold text-lg mb-3">
            Request Form Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-tt-chocolates font-medium">
                Request Form:
              </span>
              <span className="ml-2 font-tt-chocolates">
                {formData?.form_name}
              </span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">Sample ID:</span>
              <span className="ml-2 font-tt-chocolates capitalize">{id}</span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">Logged By:</span>
              <span className="ml-2 font-tt-chocolates">
                {formData?.logged_by_name}
              </span>
            </div>
            <div>
              <span className="font-tt-chocolates font-medium">
                Logged Date:
              </span>
              <span className="ml-2 font-tt-chocolates">
                {formatDate(formData?.created_at, "MMM DD, YYYY hh:mm A")}
              </span>
            </div>
          </div>
        </div>
      )}
      <Box p={3} bgcolor="white" borderRadius={4} mt={4}>
        {/* <div className="grid grid-cols-4 py-3 justify-end">
          <div className="col-span-1 col-start-4 p-2">
            <Autocomplete
              options={requestForms.map((rf) => ({ label: rf.request_name, value: rf.id }))}
              value={selectedRequest}
              getOptionLabel={(option) => option.label || ""}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              fullWidth
              size="small"
              disabled
              renderInput={(params) => (
                <TextField {...params} label="Request Form" variant="outlined" fullWidth />
              )}
            />
          </div>
        </div> */}

        {selectedRequest && (
          (() => {
            const selectedForm = requestForms.find((rf) => rf.id === selectedRequest.value);
            if (!selectedForm) return null;

            return (
              <>
                <Typography variant="h6" mb={2}>
                  Request Fields
                </Typography>
                {selectedForm && requestValues && typeof requestValues === 'object' && Object.keys(requestValues).length > 0 && (
                <div className="grid grid-cols-2 gap-4 p-2">
                  {selectedForm.fields?.map((field) => (
                    <div key={field?.id} className="col-span-2 sm:col-span-1">
                      {renderField(
                        field,
                        requestValues[field?.field_name] ?? getDefaultValue(field),
                        (val) => handleRequestChange(field?.field_name, val),
                        requestErrors[field?.field_name],
                        requestErrors[field?.field_name],
                        true,
                        true
                      )}
                    </div>
                  ))}
                </div>
              )}

                <Typography variant="h6" mt={4} mb={2}>
                  Sample Forms
                </Typography>

                {samples?.map((sample, index) => (
                  <Box key={sample.key} className="border-2 rounded-2xl" mb={2}>
                    <div className="grid grid-cols-2 gap-4 bg_secondary p-3 rounded-t-2xl">
                      <Autocomplete
                        className="col-span-2 lg:col-span-1 lg:order-1 order-2"
                        options={selectedForm.sample_form.map((sf, idx) => ({
                          label: sf.sample_name,
                          value: idx,
                        }))}
                        value={
                          selectedForm.sample_form[sample.selectedIdx]
                            ? {
                                label: selectedForm.sample_form[sample.selectedIdx].sample_name,
                                value: sample.selectedIdx,
                              }
                            : null
                        }
                        getOptionLabel={(option) => option.label || ""}
                        isOptionEqualToValue={(opt, val) => opt.value === val.value}
                        fullWidth
                        onChange={(e, opt) => handleSampleSelect(index, opt ? opt.value : null)}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Select Sample Form"
                            variant="outlined"
                            size="small"
                            error={!!sample.errors._select}
                            helperText={sample.errors._select || ""}
                          />
                        )}
                      />
                      <div className="flex justify-end col-span-2 lg:col-span-1 lg:order-2 order-1">
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<FaTrash />}
                          onClick={() => removeSample(index)}
                          mt={2}
                        >
                          Remove Sample
                        </Button>
                      </div>
                    </div>
                    {sample.selectedIdx !== null && (
                      <div className="grid grid-cols-2 gap-4 mt-4 p-3">
                        {selectedForm.sample_form[sample.selectedIdx]?.fields?.map((field) => (
                          <div key={field.id} className="col-span-2 sm:col-span-1">
                            {renderField(
                              field,
                              sample.values[field.field_name],
                              (val) => handleSampleChange(index, field.field_name, val),
                              sample.errors[field.field_name],
                              sample.errors[field.field_name],
                              true,
                              false
                            )}
                          </div>
                        )) || null }
                      </div>
                    )}
                  </Box>
                ))}

                <Button variant="outlined" startIcon={<FaPlus />} onClick={addSample}>
                  Add Sample
                </Button>

                <Box display="flex" justifyContent="end" gap={2} mt={4}>
                  <button className="btn btn_danger" onClick={() => setSelectedRequest(null)}>
                    Cancel
                  </button>
                  <button
                    className="btn btn_primary !px-8"
                    onClick={handleSubmit}
                    disabled={submitLoading}
                  >
                    {submitLoading ? <CircularProgress size={24} color="white" /> : "Update"}
                  </button>
                </Box>
              </>
            );
          })()
        )}
      </Box>
    </>
  );
};

export default EditManageRequest;