import { Autocomplete, TextField } from "@mui/material";
import React, { useEffect, useState } from "react";
import { LuRefreshCcw } from "react-icons/lu";
import AnalysisModal from "../../components/modals/AnalysisModal";
import ProductsModal from "../../components/modals/ProductsModal";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, createFormData } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import usePermission from "../../hooks/usePermission";
import PermissionGate from "../../components/PermissionGate";
import { Navigate } from "react-router-dom";

const OracleApi = () => {
  const { canView, canCreate, canEdit, canDelete } = usePermission("app_dynamicformentry");

  // Redirect if user doesn't have create permission (Sample Log is for creating samples)
  if (!canCreate) {
    return <Navigate to="/dashboard" replace />;
  }

  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showProducts, setShowProducts] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sampleForms, setSampleForms] = useState([]);
  const [selectedSample, setSelectedSample] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const [listOptionsByRef, setListOptionsByRef] = useState({});
  const [listLoadingByRef, setListLoadingByRef] = useState({});
  const [tableOptionsByName, setTableOptionsByName] = useState({});
  const [tableLoadingByName, setTableLoadingByName] = useState({});
  const [repetitions, setRepetitions] = useState(1);
  const needsProduct = (name) => name === "app_samplingpoint" || name === "app_grade";
  // product type dependency similar to product dependency
  const needsProductType = (name) => name === "app_product"; // enforce selecting product type before product
  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`sample-forms/?all=true`);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setSampleForms(response?.data);
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // Fetch list values by list_ref and cache by ref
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
      console.log(errMsg);
      setListOptionsByRef((prev) => ({ ...prev, [listRef]: [] }));
    } finally {
      setListLoadingByRef((prev) => ({ ...prev, [listRef]: false }));
    }
  };
  // Fetch link to table values 
  const fetchTableOptions = async (tableName, selectedProductId = null, selectedProductTypeId = null) => {

    if (!tableName) return;

    const requiresProduct = needsProduct(tableName);
    const requiresProductType = needsProductType(tableName);

    if (requiresProduct && !selectedProductId) {
      // Do not call API until product is selected
      return;
    }
    if (requiresProductType && !selectedProductTypeId) {
      // Do not call API until product type is selected (for product table)
      return;
    }
    const cacheKey = requiresProduct
      ? `${tableName}:${selectedProductId}`
      : requiresProductType
        ? `${tableName}:ptype:${selectedProductTypeId}`
        : tableName;
    if (tableOptionsByName[cacheKey]) return;

    setTableLoadingByName((prev) => ({ ...prev, [cacheKey]: true }));
    try {
      const payload = requiresProduct
        ? { table_name: tableName, product_id: selectedProductId }
        : requiresProductType
          ? { table_name: tableName, product_type_id: selectedProductTypeId }
          : { table_name: tableName };
      const response = await apiClient.post(`table-data/`, { ...payload, all: true });
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
        setTableOptionsByName((prev) => ({ ...prev, [cacheKey]: [] }));
        return;
      }
      const options = Array.isArray(response?.data?.data)
        ? response.data.data.map((v) => ({
          label: v.name || v.symbol || v.id, // pick the best display field
          value: v.id,
        }))
        : [];
      setTableOptionsByName((prev) => ({ ...prev, [cacheKey]: options }));
    } catch (error) {
      console.log(error?.message || "Failed to load table values");
      setTableOptionsByName((prev) => ({ ...prev, [cacheKey]: [] }));
    } finally {
      setTableLoadingByName((prev) => ({ ...prev, [cacheKey]: false }));
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedForm = React.useMemo(
    () => sampleForms.find((sf) => sf.id === selectedSample?.value) || null,
    [sampleForms, selectedSample]
  );

  useEffect(() => {
    if (selectedForm && Array.isArray(selectedForm.fields)) {
      const init = {};
      selectedForm.fields.forEach((f) => {
        if (f.field_property === "attachment") {
          init[f.id] = null;
        } else {
          init[f.id] = "";
        }
      });
      setFormValues(init);
      setFormErrors({});
    } else {
      setFormValues({});
      setFormErrors({});
    }
  }, [selectedForm]);

  // Load list and link to table options for all list fields in the selected form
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

    // Determine selected product (if any)
    const productField = selectedForm.fields.find(
      (f) => f.field_property === "link_to_table" && f.link_to_table === "app_product"
    );
    const selectedProductId = productField ? formValues[productField.id] : null;

    // Determine selected product type (if any)
    const productTypeField = selectedForm.fields.find(
      (f) => f.field_name == "Product Type"
    );
    const selectedProductTypeId = productTypeField ? formValues[productTypeField.id] : null;
    // Load link_to_table fields
    const uniqueTables = Array.from(
      new Set(
        selectedForm.fields
          .filter((f) => f.field_property === "link_to_table" && f.link_to_table)
          .map((f) => f.link_to_table)
      )
    );

    uniqueTables.forEach((tbl) => {
      if (needsProduct(tbl)) {
        fetchTableOptions(tbl, selectedProductId, selectedProductTypeId);
      } else if (needsProductType(tbl)) {
        fetchTableOptions(tbl, selectedProductId, selectedProductTypeId);
      } else {
        fetchTableOptions(tbl);
      }
    });
  }, [selectedForm, formValues]);


  const handleFieldChange = (field, value) => {
    setFormValues((prev) => ({ ...prev, [field.id]: value }));
    setFormErrors((prev) => ({ ...prev, [field.id]: undefined }));
  };

  const renderField = (field) => {
    const commonProps = {
      fullWidth: true,
      // size: "small",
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
          options.find((o) => o.value === (formValues[field.id] ?? null)) ||
          null;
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
        // Build cache key that may depend on selected product
        const productField = selectedForm?.fields?.find(
          (f) => f.field_property === "link_to_table" && f.link_to_table === "app_product"
        );
        const productTypeField = selectedForm?.fields?.find(
          (f) => f.field_name == "Product Type"
        );
        const selectedProductId = productField ? formValues[productField.id] : null;
        const selectedProductTypeId = productTypeField ? formValues[productTypeField.id] : null;
        const requiresProduct = needsProduct(field.link_to_table);
        const requiresProductType = needsProductType(field.link_to_table);
        const cacheKey = requiresProduct && selectedProductId
          ? `${field.link_to_table}:${selectedProductId}`
          : requiresProductType && selectedProductTypeId
            ? `${field.link_to_table}:ptype:${selectedProductTypeId}`
            : field.link_to_table;

        const options = Array.isArray(tableOptionsByName[cacheKey])
          ? tableOptionsByName[cacheKey]
          : [];
        const loading = !!tableLoadingByName[cacheKey];
        const valueObj =
          options.find((o) => o.value === (formValues[field.id] ?? null)) ||
          null;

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
                helperText={
                  requiresProduct && !selectedProductId
                    ? "Select product first"
                    : requiresProductType && !selectedProductTypeId
                      ? "Select product type first"
                      : formErrors[field.id] || ""
                }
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

  const handleSubmit = async () => {
    if (!selectedForm) {
      toast.error("Select a sample form");
      return;
    }
    const errors = {};
    (selectedForm.fields || []).forEach((f) => {
      const val = formValues[f.id];
      const isEmpty = (f.field_property === "attachment") ? !val : val === "" || val === null || typeof val === "undefined";
      if (f.required && isEmpty) {
        errors[f.id] = "This field is required";
      }
    });
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill all required fields");
      return;
    }

    // Build payload mapping field names to properly typed values
    const payload = {};
    (selectedForm.fields || []).forEach((f) => {
      const raw = formValues[f.id];
      if (raw === null || typeof raw === "undefined" || raw === "") return; // skip empty optional

      switch (f.field_property) {
        case "date": {
          payload[f.field_name] = raw;
          break;
        }
        case "numeric": {
          const n = Number(raw);
          payload[f.field_name] = Number.isFinite(n) ? n : raw;
          break;
        }
        case "list":
        case "link_to_table": {
          const maybeN = Number(raw);
          payload[f.field_name] = raw !== "" && !Number.isNaN(maybeN) ? maybeN : raw;
          break;
        }
        case "attachment": {
          payload[f.field_name] = raw; // include file in FormData payload
          break;
        }
        case "text":
        default:
          payload[f.field_name] = raw;
      }
    });

    // Append analyses from the selected form
    let analyses = [];
    if (Array.isArray(selectedForm.group_analysis_ids)) {
      analyses = selectedForm.group_analysis_ids;
    } else if (Array.isArray(selectedForm.group_analysis_list)) {
      analyses = selectedForm.group_analysis_list.map((a) => a.id).filter(Boolean);
    }
    payload.analyses = analyses;

    try {
      setSubmitLoading(true);
      const formData = createFormData(payload);
      const response = await apiClient.post(`sample-forms/${selectedForm.id}/submit/${repetitions}/`, formData);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      response?.data?.messages?.forEach((msg) => {
        toast.success(msg);
      });
      // toast.success("Sample submitted successfully");
    } catch (error) {
      toast.error(error?.message || "Submission failed");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleAPI = async () => {
    const batchField = selectedForm?.fields?.find(
      (f) => f.field_name === "Batch Number"
    );

    if (!batchField) return;

    const batchNumber = formValues[batchField.id];

    if (!batchNumber) {
      toast.error("Batch Number is required");
      return;
    }

    try {
      // 1. Fetch the data (assuming the API returns the XML string)
      const response = await apiClient.get("/fetch-oracle-batch/", {
        batchNumber: batchNumber,
      });

      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }

      const data = response?.data?.data;

      // clone current values
      const updatedValues = { ...formValues };

      // field mapping
      const fieldMap = {
        "Batch Number": data.batch_number,
        "Product": data.item_number,
        "Description": data.item_description,
        "Manufacturing Date": data.origination_date,
        "Expiry Date": data.expiry_date,
      };

      selectedForm.fields.forEach((field) => {
        const value = fieldMap[field.field_name];

        if (!value) return;

        if (field.field_property === "date") {
          updatedValues[field.id] = value;
          return;
        }

        if (field.field_property === "list") {
          const options = listOptionsByRef[field.list_ref] || [];

          const match = options.find(
            (o) =>
              o.label?.toLowerCase() === String(value).toLowerCase() ||
              String(o.value) === String(value)
          );

          updatedValues[field.id] = match ? match.value : "";
          return;
        }

        if (field.field_property === "link_to_table") {
          const cacheKey = field.link_to_table;

          const options = tableOptionsByName[cacheKey] || [];

          const match = options.find(
            (o) =>
              o.label?.toLowerCase() === String(value).toLowerCase() ||
              String(o.value) === String(value)
          );

          updatedValues[field.id] = match ? match.value : "";
          return;
        }

        updatedValues[field.id] = value;
      });

      console.log("UPDATED VALUES:", updatedValues);

      setFormValues(updatedValues);
      toast.success("Oracle data loaded successfully");
    } catch (error) {
      console.error(error);
      toast.error(error?.message || "Failed to fetch Oracle data");
    }
  };

  return (
    <>
      {loading && <LoadingOverlay />}
      {/* <div className="flex justify-between flex-wrap py-3 border-b-[0.5px] border-[#CDCDCD]">
        <div>
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold my-2 text-2xl leading-none tracking-normal align-bottom">
              Sample Log
            </h1>
            <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
              Track sprint execution, backlog quality, and scope evolution.
            </p>
          </div>
        </div>
      </div> */}
      <div className="flex justify-between items-center bg_primary p-4 rounded-2xl mt-4">
        <p className="text-2xl text-white">Sample Log</p>
        <div className="flex justify-start gap-3 py-3">
          <button className="btn btn_danger flex items-center gap-2" onClick={() => { setSampleForms([]); fetchData(); }}>
            <LuRefreshCcw />
            Refresh
          </button>
          <button
            className="btn btn_success"
            onClick={() => {
              setShowAnalysis(true);
            }}
          >
            Create New Analysis
          </button>
          <button
            className="btn btn_primary !bg-white !text-black"
            onClick={() => {
              setShowProducts(true);
            }}
          >
            Create New Product
          </button>
        </div>
      </div>
      <div className="bg-white p-3 rounded-2xl mt-4">

        <div className="grid grid-cols-4 py-3 justify-end">
          <div className="col-span-1 p-2">
            <TextField
              label="Repetitions"
              variant="outlined"
              fullWidth
              size="small"
              InputLabelProps={{
                shrink: true
              }}
              type="number"
              inputProps={{
                min: 1
              }}
              value={repetitions}
              onChange={(e) => setRepetitions(e.target.value)}
            />
          </div>
          <div className="col-span-1 col-start-4 p-2">
            <Autocomplete
              options={sampleForms.map((ug) => ({ label: ug.sample_name, value: ug.id }))}
              value={selectedSample}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              fullWidth
              size="small"
              onChange={(e, value) => setSelectedSample(value)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Sample Form"
                  variant="outlined"
                  fullWidth
                />
              )}
            />
          </div>
        </div>

        {selectedForm && (
          <div className="grid grid-cols-2 gap-4 p-2">
            {(selectedForm.fields || [])
              .slice()
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map((field) => (
                <div key={field.id} className="col-span-2 sm:col-span-1">
                  {renderField(field)}
                </div>
              ))}
          </div>
        )}

        <div className="flex justify-end gap-4">
          {selectedForm?.sample_name === 'DZRT Nicotine Pouches' && (
            <button className="btn btn_primary !px-8" onClick={handleAPI}>
              Fetch Batch from Oracle
            </button>
          )}
          <button className="btn btn_danger">
            Cancel
          </button>
          <button className="btn btn_primary !px-8" onClick={handleSubmit} disabled={submitLoading}>
            {submitLoading ? "Submitting..." : "Log"}
          </button>
        </div>
      </div>
      {showAnalysis && (
        <AnalysisModal
          show={showAnalysis}
          onHide={() => setShowAnalysis(false)}
          modalMode="add"
        />
      )}
      {showProducts && (
        <ProductsModal
          show={showProducts}
          onHide={() => setShowProducts(false)}
          modalMode="add"
        />
      )}
    </>
  );
};

export default OracleApi;
