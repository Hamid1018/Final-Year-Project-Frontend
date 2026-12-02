import React, { useEffect, useState } from "react";
import { Box, TextField, Typography, MenuItem, CircularProgress } from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { useLocation, useNavigate } from "react-router-dom";

const InstrumentIntegrationModal = ( ) => {
  const [instruments, setInstruments] = useState([]);
  const [samples, setSamples] = useState([]);
  const [loadingInstruments, setLoadingInstruments] = useState(false);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const data = location.state?.item;
  const modalMode = location.state?.modalMode || "add";

  
  const validationSchema = Yup.object().shape({
    sample_id: Yup.number().required("Sample is required"),
    sample_name: Yup.string().nullable(),
    // instrument_id: Yup.number().required("Instrument is required"),
    analysis_name: Yup.string().required("Analysis Name is required"),
    result: Yup.string().required("Result is required"),
    status: Yup.string().nullable(),
    // remarks: Yup.string().nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      sample_id: data?.sample_id || "",
      sample_name: data?.sample_name || "",
      // instrument_id: data?.instrument_id || data?.instrument?.id || "",
      analysis_name: data?.analysis_name || "",
      result: data?.result || "",
      status: data?.status || "pending",
      // remarks: data?.remarks || "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting: setFormikSubmitting }) => {
      try {
        setFormikSubmitting(true);
        setSubmitting(true);
        const payload = {
          sample_id: values.sample_id,
          sample_name: values.sample_name,
          product_name: values.sample_name,
          // instrument_id: values.instrument_id,
          analysis_name: values.analysis_name,
          result: values.result,
          status: values.status,
          // remarks: values.remarks,
        };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("instruments-integration/", payload);
        } else {
          response = await apiClient.patch(`instruments-integration/${data?.id}/`, payload);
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
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(`Instrument integration ${modalMode === "add" ? "added" : "updated"} successfully`);
       
        onHide();
      } catch (error) {
        toast.error(error?.message || "Something went wrong");
      } finally {
        setFormikSubmitting(false);
        setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    const fetchOptions = async () => {
      setLoadingSamples(true);
      setLoadingInstruments(true);
      try {
        const [samplesResponse, instrumentsResponse] = await Promise.all([
          apiClient.get("sample-entries/?all=true"),
          apiClient.get("instruments/?all=true"),
        ]);

        if (samplesResponse.ok) {
          const payload = samplesResponse?.data || {};
          const list = Array.isArray(payload) ? payload : payload?.results || [];
          setSamples(list);
        }

        if (instrumentsResponse.ok) {
          const payload = instrumentsResponse?.data || {};
          const list = Array.isArray(payload) ? payload : payload?.results || [];
          setInstruments(list);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingSamples(false);
        setLoadingInstruments(false);
      }
    };

    fetchOptions();
  }, []);

  const handleSampleChange = (event) => {
    const selectedId = event.target.value;
    const selectedSample = samples.find((sample) => String(sample.id) === String(selectedId));
    formik.setFieldValue("sample_id", selectedId);
    formik.setFieldValue("sample_name", selectedSample?.form_name || selectedSample?.name || "");
  };

  const onHide = () => {
    navigate(-1);
  }

  return (
    <div className="" onClick={onHide}>
      <div className="bg-white " onClick={(e) => e.stopPropagation()}>
        {(formik.isSubmitting || submitting) && <LoadingOverlay />}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add Instrument Integration" : "Edit Instrument Integration"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={onHide} />
        </div>

        <Box component="form" onSubmit={formik.handleSubmit} noValidate className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            <TextField
              select
              name="sample_id"
              label="Sample"
              fullWidth
              value={formik.values.sample_id}
              onChange={handleSampleChange}
              error={formik.touched.sample_id && Boolean(formik.errors.sample_id)}
              helperText={formik.touched.sample_id && formik.errors.sample_id}
              disabled={loadingSamples}
            >
              {loadingSamples ? (
                <MenuItem value=""><em>Loading samples...</em></MenuItem>
              ) : (
                samples.map((sample) => (
                  <MenuItem key={sample.id} value={sample.id}>
                    {`${sample.id} - ${sample.form_name || sample.name || "Unnamed sample"}`}
                  </MenuItem>
                ))
              )}
            </TextField>

            {/* <TextField
              select
              name="instrument_id"
              label="Instrument"
              fullWidth
              value={formik.values.instrument_id}
              onChange={formik.handleChange}
              error={formik.touched.instrument_id && Boolean(formik.errors.instrument_id)}
              helperText={formik.touched.instrument_id && formik.errors.instrument_id}
              disabled={loadingInstruments}
            >
              {loadingInstruments ? (
                <MenuItem value=""><em>Loading instruments...</em></MenuItem>
              ) : (
                instruments.map((instrument) => (
                  <MenuItem key={instrument.id} value={instrument.id}>
                    {instrument.name}
                  </MenuItem>
                ))
              )}
            </TextField> */}

            <TextField
              name="analysis_name"
              label="Analysis Name"
              fullWidth
              value={formik.values.analysis_name}
              onChange={formik.handleChange}
              error={formik.touched.analysis_name && Boolean(formik.errors.analysis_name)}
              helperText={formik.touched.analysis_name && formik.errors.analysis_name}
            />

            <TextField
              name="result"
              label="Result"
              fullWidth
              value={formik.values.result}
              onChange={formik.handleChange}
              error={formik.touched.result && Boolean(formik.errors.result)}
              helperText={formik.touched.result && formik.errors.result}
            />

            <TextField
              select
              name="status"
              label="Status"
              fullWidth
              value={formik.values.status}
              onChange={formik.handleChange}
            >
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </TextField>

            {/* <TextField
              name="remarks"
              label="Remarks"
              fullWidth
              multiline
              rows={3}
              value={formik.values.remarks}
              onChange={formik.handleChange}
            /> */}
          </div>

          <Box mt={2} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={onHide}>
              Cancel
            </button>
            <button className="btn_primary" type="submit" disabled={formik.isSubmitting || submitting}>
              {formik.isSubmitting || submitting ? "Saving..." : modalMode === "add" ? "Add" : "Update"}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default InstrumentIntegrationModal;
