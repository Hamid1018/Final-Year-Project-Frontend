import React, { useState, useEffect } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  Button,
  FormControlLabel,
  Checkbox,
  FormControl,
  FormLabel,
  RadioGroup,
  Radio,
  CircularProgress,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";

// ---------------------------------------------------------------------------
// Choices
// ---------------------------------------------------------------------------
const SAMPLING_TYPE_CHOICES = [
  { value: "high_risk", label: "High Risk" },
  { value: "low_risk", label: "Low Risk" },
];

const CONDITION_CHOICES = [
  { value: "good", label: "Good" },
  { value: "damaged", label: "Damaged" },
];

const OBSERVATION_CHOICES = [
  { value: "none", label: "None" },
  { value: "observed", label: "Observed" },
];

const AVAILABILITY_CHOICES = [
  { value: "available", label: "Available" },
  { value: "missing", label: "Missing" },
];

const SAMPLING_LEVEL_CHOICES = [
  { value: "pallet", label: "Pallet" },
  { value: "carton", label: "Carton" },
  { value: "unit", label: "Unit" },
  { value: "n", label: "N" },
];

const DECISION_CHOICES = [
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "partial", label: "Partially Accepted" },
];

const CLARITY_CHOICES = [
  { value: "clear", label: "Clear" },
  { value: "not_clear", label: "Not Clear" },
];

const PRESENCE_CHOICES = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
];

const TYPE_OPTIONS = [
  // { label: "Finished Goods", value: "FINISHED_GOODS" },
  // { label: "Blend", value: "BLEND" },
  { label: "Raw", value: "RAW_MATERIALS" },
  { label: "Packaging", value: "PACKAGING_MATERIALS" },
  { label: "Flavour", value: "FLAVOUR_MATERIALS" },
];

// ---------------------------------------------------------------------------
// InspectionModal
// ---------------------------------------------------------------------------
const InspectionModal = ({
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Load Products
  useEffect(() => {
    const loadProducts = async () => {
      setLoadingProducts(true);
      try {
        const response = await apiClient.get("products/?all=true");
        setProducts(response.data?.results || response.data || []);
      } catch (error) {
        console.error("Error loading products:", error);
        toast.error("Failed to load products");
      } finally {
        setLoadingProducts(false);
      }
    };
    loadProducts();
  }, []);

  // Validation Schema
  const validationSchema = Yup.object().shape({
    material_type: Yup.string().required("Material type is required"),
    material: Yup.number().required("Material/Product is required"),
    sampling_type: Yup.string().required("Sampling type is required"),
    sampling_level_applied: Yup.array().of(Yup.string()).min(1, "Select at least one sampling level"),
    grn_number: Yup.string().required("GRN number is required"),
    received_total_number: Yup.number()
      .typeError("Must be a number")
      .required("Received total number is required"),
    vendor_lot_number: Yup.string().required("Vendor lot number is required"),
    number_of_containers_to_be_opened: Yup.number()
      .typeError("Must be a number")
      .required("Number of containers is required"),
    no_of_cartons_to_be_opened: Yup.number()
      .typeError("Must be a number")
      .required("Number of cartons is required"),
    sampled_quantity: Yup.string().required("Sampled quantity is required"),
    // sampled_by: Yup.string().required("Sampled by is required"),
    checked_by: Yup.string(),
    checked_sign_date: Yup.string().nullable(),
    approved_by: Yup.string(),
    approved_sign_date: Yup.string().nullable(),
    decision: Yup.string().nullable(),
    accepted_quantity: Yup.number().nullable().when("decision", {
      is: (val) => val === "accepted" || val === "partial",
      then: (schema) => schema.required("Accepted quantity is required"),
    }),
  });

  // Formik
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      material: modalMode === "edit"
        ? typeof data?.material === "object" ? data.material?.id : data?.material || ""
        : "",

      material_type: modalMode === "edit"
        ? data?.material_type || data?.material?.product_type || data?.material?.type || ""
        : "",
      sampling_type: modalMode === "edit" ? data?.sampling_type || "high_risk" : "high_risk",
      high_risk_reason: modalMode === "edit" ? data?.high_risk_reason || "" : "",
      leakage_contamination: modalMode === "edit" ? data?.leakage_contamination || "none" : "none",
      outer_packaging_condition: modalMode === "edit" ? data?.outer_packaging_condition || "good" : "good",
      container_sealing_closure: modalMode === "edit" ? data?.container_sealing_closure || "good" : "good",
      material_visual_appearance: modalMode === "edit" ? data?.material_visual_appearance || "normal" : "normal",
      msds_sds: modalMode === "edit" ? data?.msds_sds || "available" : "available",
      coa: modalMode === "edit" ? data?.coa || "available" : "available",
      sampling_level_applied: modalMode === "edit"
        ? Array.isArray(data?.sampling_level_applied)
          ? data.sampling_level_applied
          : data?.sampling_level_applied
            ? [data.sampling_level_applied]
            : []
        : [],
      no_of_cartons_to_be_opened: modalMode === "edit" ? data?.no_of_cartons_to_be_opened || "" : "",
      retain_sample_quantity: modalMode === "edit" ? data?.retain_sample_quantity || "" : "",

      grn_number: modalMode === "edit" ? data?.grn_number || "" : "",
      received_total_number: modalMode === "edit" ? data?.received_total_number || "" : "",
      vendor_lot_number: modalMode === "edit" ? data?.vendor_lot_number || "" : "",

      clarity: modalMode === "edit" ? data?.clarity || "not_clear" : "not_clear",
      item_description: modalMode === "edit" ? data?.item_description || "absent" : "absent",
      supplier_name: modalMode === "edit" ? data?.supplier_name || "absent" : "absent",
      supplier_lot_number: modalMode === "edit" ? data?.supplier_lot_number || "absent" : "absent",
      manufacturing_date: modalMode === "edit" ? data?.manufacturing_date || "absent" : "absent",
      expiry_date: modalMode === "edit" ? data?.expiry_date || "absent" : "absent",

      number_of_containers_to_be_opened: modalMode === "edit" ? data?.number_of_containers_to_be_opened || "" : "",
      sampled_quantity: modalMode === "edit" ? data?.sampled_quantity || "" : "",
      sampled_by: modalMode === "edit" ? data?.sampled_by || "" : "",

      container_sealed_after_sampling: modalMode === "edit" ? Boolean(data?.container_sealed_after_sampling) : false,
      container_labeled_after_sealed: modalMode === "edit" ? Boolean(data?.container_labeled_after_sealed) : false,

      checked_by: modalMode === "edit" ? data?.checked_by || "" : "",
      checked_sign_date: modalMode === "edit" ? data?.checked_sign_date || null : null,
      approved_by: modalMode === "edit" ? data?.approved_by || "" : "",
      approved_sign_date: modalMode === "edit" ? data?.approved_sign_date || null : null,

      decision: modalMode === "edit" ? data?.decision || "" : "",
      accepted_quantity: modalMode === "edit" ? data?.accepted_quantity || "" : "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        const payload = { ...values };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("inspections/", payload);
        } else {
          response = await apiClient.patch(`inspections/${data.inspection_sheet_no}/`, payload);
        }

        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(`Inspection ${modalMode === "add" ? "added" : "updated"} successfully`);
        if (fetchData) await fetchData();
        onHide();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const filteredProducts = formik.values.material_type
    ? products.filter((product) => {
        const productType = product?.product_type || product?.type || "";
        return productType === formik.values.material_type;
      })
    : [];

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-[1100px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <Typography variant="h5" className="text_primary">
            {modalMode === "add" ? "Add New Inspection" : "Edit Inspection"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer" onClick={onHide} />
        </div>

        {/* Form */}
        <Box component="form" onSubmit={formik.handleSubmit} noValidate>
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-200px)] overflow-auto py-4 border-t border-b border-gray-200">


             <TextField
                name="inspection_sheet_no"
                label="Incoming Material Sample Inspection Sheet No"
                disabled
                fullWidth
                value={data?.inspection_sheet_no}
                // onChange={formik.handleChange}
              />

            <Autocomplete
              options={TYPE_OPTIONS}
              value={TYPE_OPTIONS.find((option) => option.value === formik.values.material_type) || null}
              getOptionLabel={(option) => option?.label || ""}
              isOptionEqualToValue={(option, value) => option?.value === value?.value}
              onChange={(_event, newValue) => {
                formik.setFieldValue("material_type", newValue?.value || "");
                formik.setFieldValue("material", "");
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Material Type *"
                  error={formik.touched.material_type && Boolean(formik.errors.material_type)}
                  helperText={formik.touched.material_type && formik.errors.material_type}
                />
              )}
            />

            {/* 1. Material */}
            <Autocomplete
              options={filteredProducts}
              getOptionLabel={(option) => option?.name || ""}
              value={filteredProducts.find((p) => p.id === formik.values.material) || null}
              loading={loadingProducts}
              disabled={!formik.values.material_type || loadingProducts}
              onChange={(_event, newValue) => {
                formik.setFieldValue("material", newValue?.id || "");
              }}
              isOptionEqualToValue={(option, value) => option?.id === value?.id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Material/Product *"
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        {loadingProducts ? <CircularProgress size={20} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                  error={formik.touched.material && Boolean(formik.errors.material)}
                  helperText={formik.touched.material && formik.errors.material}
                />
              )}
            />


            {/* Sampling Type */}
            <FormControl component="fieldset">
              <FormLabel>Sampling Type *</FormLabel>
              <RadioGroup
                row
                name="sampling_type"
                value={formik.values.sampling_type}
                onChange={formik.handleChange}
              >
                {SAMPLING_TYPE_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <div className="flex items-center gap-2">

            <TextField name="received_total_number" label="Total Qty Received *" type="number" fullWidth value={formik.values.received_total_number} onChange={formik.handleChange} error={formik.touched.received_total_number && Boolean(formik.errors.received_total_number)} helperText={formik.touched.received_total_number && formik.errors.received_total_number} />
            
            {/* <div className="flex flex-col gap-2 w-[50%]"> */}

            
                        <TextField name="grn_number" label="GRN Number *" fullWidth value={formik.values.grn_number} onChange={formik.handleChange} error={formik.touched.grn_number && Boolean(formik.errors.grn_number)} helperText={formik.touched.grn_number && formik.errors.grn_number} />
            
                        <TextField name="vendor_lot_number" label="Vendor Lot Number *" fullWidth value={formik.values.vendor_lot_number} onChange={formik.handleChange} error={formik.touched.vendor_lot_number && Boolean(formik.errors.vendor_lot_number)} helperText={formik.touched.vendor_lot_number && formik.errors.vendor_lot_number} />
                        
            {/* </div> */}

            </div>

            {/* High Risk Reason */}
            {formik.values.sampling_type === "high_risk" && (
              <TextField
                name="high_risk_reason"
                label="High Risk Reason"
                fullWidth
                multiline
                rows={1}
                value={formik.values.high_risk_reason}
                onChange={formik.handleChange}
              />
            )}

            <div className="col-span-2">
              <h3 className="font-bold text-2xl">A- Supplier Label Information And Shipment Inspection</h3>
            </div>

            {/* GRN, Received Qty, Vendor Lot */}
            {/* Clarity, Presence Fields as Checkboxes */}
            <FormControl component="fieldset">
              <FormLabel>Clarity</FormLabel>
              <RadioGroup
                row
                name="clarity"
                value={formik.values.clarity}
                onChange={formik.handleChange}
              >
                {CLARITY_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            {/* Leakage / Contamination */}
            <FormControl component="fieldset">
              <FormLabel>Leakage / Contamination</FormLabel>
              <RadioGroup
                row
                name="leakage_contamination"
                value={formik.values.leakage_contamination}
                onChange={formik.handleChange}
              >
                {OBSERVATION_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    value={o.value}
                    control={<Radio />}
                    label={o.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>Item Description</FormLabel>
              <RadioGroup
                row
                name="item_description"
                value={formik.values.item_description}
                onChange={formik.handleChange}
              >
                {PRESENCE_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>
            
            <FormControl component="fieldset">
              <FormLabel>Outer Packaging Condition</FormLabel>
              <RadioGroup
                row
                name="outer_packaging_condition"
                value={formik.values.outer_packaging_condition}
                onChange={formik.handleChange}
              >
                {CONDITION_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    value={o.value}
                    control={<Radio />}
                    label={o.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>Supplier Name</FormLabel>
              <RadioGroup
                row
                name="supplier_name"
                value={formik.values.supplier_name}
                onChange={formik.handleChange}
              >
                {PRESENCE_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>
            
            <FormControl component="fieldset">
              <FormLabel>Container Sealing / Closure</FormLabel>
              <RadioGroup
                row
                name="container_sealing_closure"
                value={formik.values.container_sealing_closure}
                onChange={formik.handleChange}
              >
                {CONDITION_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    value={o.value}
                    control={<Radio />}
                    label={o.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>Supplier Lot Number</FormLabel>
              <RadioGroup
                row
                name="supplier_lot_number"
                value={formik.values.supplier_lot_number}
                onChange={formik.handleChange}
              >
                {PRESENCE_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>
            
            {/* <TextField
              name="material_visual_appearance"
              label="Material Visual Appearance"
              fullWidth
              value={formik.values.material_visual_appearance}
              onChange={formik.handleChange}
            /> */}

            <FormControl component="fieldset">
              <FormLabel>Material Visual Appearance</FormLabel>
              <RadioGroup
                row
                name="material_visual_appearance"
                value={formik.values.material_visual_appearance}
                onChange={formik.handleChange}
              >
                
                  <FormControlLabel
                    key="normal"
                    value="normal"
                    control={<Radio />}
                    label="Normal"
                  />
                  <FormControlLabel
                    key="abnormal"
                    value="abnormal"
                    control={<Radio />}
                    label="Abnormal"
                  />
                
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>Manufacturing Date</FormLabel>
              <RadioGroup
                row
                name="manufacturing_date"
                value={formik.values.manufacturing_date}
                onChange={formik.handleChange}
              >
                {PRESENCE_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>
            
            <FormControl component="fieldset">
              <FormLabel>MSDS / SDS</FormLabel>
              <RadioGroup
                row
                name="msds_sds"
                value={formik.values.msds_sds}
                onChange={formik.handleChange}
              >
                {AVAILABILITY_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    value={o.value}
                    control={<Radio />}
                    label={o.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>Expiry Date</FormLabel>
              <RadioGroup
                row
                name="expiry_date"
                value={formik.values.expiry_date}
                onChange={formik.handleChange}
              >
                {PRESENCE_CHOICES.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>COA</FormLabel>
              <RadioGroup
                row
                name="coa"
                value={formik.values.coa}
                onChange={formik.handleChange}
              >
                {AVAILABILITY_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    value={o.value}
                    control={<Radio />}
                    label={o.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            <Box />


            <div className="col-span-2">
              <h3 className="font-bold text-2xl">B- Sampling Information</h3>
            </div>




            <FormControl component="fieldset" className={formik.values.sampling_level_applied.length > 0 ? "" : "col-span-2"}  >
              <FormLabel>Sampling Level Applied</FormLabel>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1 }}>
                {SAMPLING_LEVEL_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    control={
                      <Checkbox
                        checked={Array.isArray(formik.values.sampling_level_applied) && formik.values.sampling_level_applied.includes(o.value)}
                        onChange={(e) => {
                          const current = Array.isArray(formik.values.sampling_level_applied) ? formik.values.sampling_level_applied : [];
                          if (e.target.checked) {
                            formik.setFieldValue('sampling_level_applied', [...current, o.value]);
                          } else {
                            formik.setFieldValue('sampling_level_applied', current.filter((v) => v !== o.value));
                          }
                        }}
                        name="sampling_level_applied"
                      />
                    }
                    label={o.label}
                  />
                ))}
              </Box>
              {formik.touched.sampling_level_applied && formik.errors.sampling_level_applied && (
                <Typography color="error" variant="caption">{formik.errors.sampling_level_applied}</Typography>
              )}
            </FormControl>
            
                        {Array.isArray(formik.values.sampling_level_applied) && formik.values.sampling_level_applied.length > 0 && (
                          <TextField
                            name="sampled_by"
                            label="Sampled By (initial)"
                            fullWidth
                            value={formik.values.sampled_by}
                            onChange={formik.handleChange}
                            error={formik.touched.sampled_by && Boolean(formik.errors.sampled_by)}
                            helperText={formik.touched.sampled_by && formik.errors.sampled_by}
                          />
                        )}

            <TextField
              name="number_of_containers_to_be_opened"
              label="No. of Pallets to be Opened"
              type="number"
              required
              fullWidth
              value={formik.values.number_of_containers_to_be_opened}
              onChange={formik.handleChange}
              error={formik.touched.number_of_containers_to_be_opened && Boolean(formik.errors.number_of_containers_to_be_opened)} 
              helperText={formik.touched.number_of_containers_to_be_opened && formik.errors.number_of_containers_to_be_opened}
            />

            <TextField
              name="no_of_cartons_to_be_opened"
              label="No. of Cartons to be Opened"
              type="number"
              required
              fullWidth
              value={formik.values.no_of_cartons_to_be_opened}
              onChange={formik.handleChange}
              error={formik.touched.no_of_cartons_to_be_opened && Boolean(formik.errors.no_of_cartons_to_be_opened)} 
              helperText={formik.touched.no_of_cartons_to_be_opened && formik.errors.no_of_cartons_to_be_opened}
            />

            <TextField
              name="sampled_quantity"
              label="Analytical Sampled Quantity *"
              fullWidth
              value={formik.values.sampled_quantity}
              onChange={formik.handleChange}
              error={formik.touched.sampled_quantity && Boolean(formik.errors.sampled_quantity)} 
              helperText={formik.touched.sampled_quantity && formik.errors.sampled_quantity}
            />

            <div className="flex gap-2">

            <TextField
              name="retain_sample_quantity"
              label="Retain Sample Quantity"
              fullWidth
              value={formik.values.retain_sample_quantity}
              onChange={formik.handleChange}
            />

            </div>


            <FormControl component="fieldset">
              <FormLabel>Container Sealed After Sampling</FormLabel>
              <RadioGroup
                row
                name="container_sealed_after_sampling"
                value={formik.values.container_sealed_after_sampling ? "true" : "false"}
                onChange={(e) => formik.setFieldValue("container_sealed_after_sampling", e.target.value === "true")}
              >
                <FormControlLabel value="true" control={<Radio />} label="Yes" />
                <FormControlLabel value="false" control={<Radio />} label="No" />
              </RadioGroup>
            </FormControl>

            <FormControl component="fieldset">
              <FormLabel>Container Labeled After Sealed</FormLabel>
              <RadioGroup
                row
                name="container_labeled_after_sealed"
                value={formik.values.container_labeled_after_sealed ? "true" : "false"}
                onChange={(e) => formik.setFieldValue("container_labeled_after_sealed", e.target.value === "true")}
              >
                <FormControlLabel value="true" control={<Radio />} label="Yes" />
                <FormControlLabel value="false" control={<Radio />} label="No" />
              </RadioGroup>
            </FormControl>
            
            <div className="col-span-2">
              <h3 className="font-bold text-2xl">C- Decision / Disposition</h3>
            </div>


            <TextField disabled name="checked_by" label="Checked By" fullWidth value={formik.values.checked_by} onChange={formik.handleChange} />

            <TextField disabled name="checked_sign_date" label="Checked Sign Date" type="date" InputLabelProps={{ shrink: true }} fullWidth value={formik.values.checked_sign_date} onChange={formik.handleChange} />

            <TextField disabled name="approved_by" label="Approved By" fullWidth value={formik.values.approved_by} onChange={formik.handleChange} />

            <TextField disabled name="approved_sign_date" label="Approved Sign Date" type="date" InputLabelProps={{ shrink: true }} fullWidth value={formik.values.approved_sign_date} onChange={formik.handleChange} />

            {/* Final Decision */}
            <FormControl component="fieldset">
              <FormLabel>Final Decision</FormLabel>
              <RadioGroup
                row
                name="decision"
                value={formik.values.decision}
                onChange={formik.handleChange}
              >
                {DECISION_CHOICES.map((o) => (
                  <FormControlLabel
                    key={o.value}
                    value={o.value}
                    control={<Radio />}
                    label={o.label}
                  />
                ))}
              </RadioGroup>
            </FormControl>

            {(formik.values.decision === "accepted" || formik.values.decision === "partial") && (
              <TextField
                name="accepted_quantity"
                label="Accepted Quantity *"
                type="number"
                fullWidth
                value={formik.values.accepted_quantity}
                onChange={formik.handleChange}
                error={formik.touched.accepted_quantity && Boolean(formik.errors.accepted_quantity)}
                helperText={formik.touched.accepted_quantity && formik.errors.accepted_quantity}
              />
           )} 
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outlined" onClick={onHide} disabled={formik.isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" color="primary" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? "Saving..." : modalMode === "add" ? "Add Inspection" : "Update Inspection"}
            </Button>
          </div>
        </Box>
      </div>
    </div>
  );
};

export default InspectionModal;