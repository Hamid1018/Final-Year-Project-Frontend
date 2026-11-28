import React, { useEffect, useState } from "react";
import {
  Box,
  IconButton,
  TextField,
  MenuItem,
  Tooltip,
  Switch,
} from "@mui/material";
import { FaCheck, FaEdit, FaEye } from "react-icons/fa";
import { RxCross2 } from "react-icons/rx";
import { Comment } from "@mui/icons-material";
import TableMui from "../../mui/TableMui";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import CommentModal from "../../components/modals/CommentModal";

const RequestDetails = () => {
  const { id } = useParams(); // request id
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [requestEntry, setRequestEntry] = useState(null);
  const [samples, setSamples] = useState([]);
  const [samplesRowCount, setSamplesRowCount] = useState(0);
  const [samplesPaginationModel, setSamplesPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [selectedSample, setSelectedSample] = useState(null);

  const [sampleAnalyses, setSampleAnalyses] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);

  const [componentForm, setComponentForm] = useState({});
  const [allEditedForms, setAllEditedForms] = useState({});
  const [messageComment, setMessageComment] = useState("");
  const [saving, setSaving] = useState(false);

  const [showCommentModal, setShowCommentModal] = useState(false);
  const [currentComment, setCurrentComment] = useState(null);

  const handleOpen = (event, commentData) => {
    setShowCommentModal(event.currentTarget);
    setCurrentComment(commentData);
  };
  const handleClose = () => {
    setShowCommentModal(null);
    setCurrentComment(null);
  };

  const fetchRequestDetails = async () => {
    setLoading(true);
    try {
      const page = samplesPaginationModel.page + 1;
      const page_size = samplesPaginationModel.pageSize;
      const res = await apiClient.get(`request-entries/${id}/`);
      if (!res.ok) {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to load request details"
        );
        return;
      }
      setRequestEntry(res.data);
      // If a paginated endpoint for samples exists, switch to it; otherwise, slice client-side while keeping total
      if (res.data?.sample_forms_paged) {
        const p = res.data.sample_forms_paged;
        setSamples(p.results || []);
        setSamplesRowCount(Number(p.total_records || 0));
      } else if (Array.isArray(res.data?.sample_forms)) {
        const all = res.data.sample_forms;
        setSamples(all.slice((page-1)*page_size, (page-1)*page_size + page_size));
        setSamplesRowCount(all.length);
      } else {
        setSamples([]);
        setSamplesRowCount(0);
      }
      setMessageComment(res.data?.comment || "");
    } catch (err) {
      toast.error(err?.message || "Failed to load request details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequestDetails();
  }, [id, samplesPaginationModel]);

  const fetchAnalysesForSample = async (sampleId) => {
    setLoading(true);
    try {
      const res = await apiClient.get(`entries/${sampleId}/analyses/`);
      if (!res.ok) {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to load analyses"
        );
        return [];
      }
      return res.data?.analyses || [];
    } catch (err) {
      toast.error(err?.message || "Failed to load analyses");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSample = async (sample) => {
    setSelectedSample(sample);
    setSelectedAnalysis(null);
    setComponentForm({});
    setAllEditedForms({});
    const analyses = await fetchAnalysesForSample(sample?.id);
    setSampleAnalyses(analyses);
  };

  const fetchAnalysisResults = async (analysisId) => {
    if (!selectedSample?.id) return [];
    setLoading(true);
    try {
      const res = await apiClient.get(
        `entries/${selectedSample.id}/analysis/${analysisId}/submit/`
      );
      if (res.ok) {
        return res.data.results || [];
      } else {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to fetch results"
        );
        return [];
      }
    } catch (err) {
      toast.error(err?.message || "Failed to fetch results");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const initFormForAnalysis = (analysis, results = []) => {
    const initial = {};
    analysis?.components?.forEach((c) => {
      const result = results.find((r) => (r.sample_component ?? r.component_id) === c.id) || {};
      const ctype = (c.type || "").toLowerCase();
      initial[c.id] = {
        type: c.type,
        value: result.value || "",
        numeric_value:
          result.numeric_value ??
          (ctype === "numeric" && result.value !== undefined && result.value !== null && result.value !== ""
            ? Number(result.value)
            : ""),
        list_value: ctype === "list" && result.value ? result.value : "",
        remarks: result.remarks || "",
        result_id: result.id || null,
        authorization_flag: result.authorization_flag || false,
        authorization_remark: result.authorization_remark || "",
      };
    });
    setComponentForm(initial);
    setAllEditedForms((prev) => ({
      ...prev,
      [analysis.analysis_id]: initial,
    }));
  };

  const handleRowClick = async (params) => {
    const analysis = params.row;

    // Save current form before switching
    if (selectedAnalysis && Object.keys(componentForm).length > 0) {
      setAllEditedForms((prev) => ({
        ...prev,
        [selectedAnalysis.analysis_id]: componentForm,
      }));
    }

    setSelectedAnalysis(analysis);

    if (allEditedForms[analysis.analysis_id]) {
      setComponentForm(allEditedForms[analysis.analysis_id]);
    } else {
      const results = await fetchAnalysisResults(analysis.analysis_id);
      initFormForAnalysis(analysis, results);
    }
  };

  const updateComponentValue = (componentId, field, value) => {
    setComponentForm((prev) => ({
      ...prev,
      [componentId]: {
        ...prev[componentId],
        [field]: value,
      },
    }));
  };

  const getStep = (decimals) => {
    if (!decimals || decimals <= 0) return 1;
    return Number((1 / Math.pow(10, decimals)).toFixed(decimals));
  };

  const handleSave = async (closeAfter = false) => {
    if (!selectedSample?.id) {
      toast.error("Select a sample first.");
      return;
    }

    // Update in-memory allEditedForms with current componentForm if a selection exists
    const updatedAllEditedForms = selectedAnalysis && Object.keys(componentForm).length > 0
      ? { ...allEditedForms, [selectedAnalysis.analysis_id]: componentForm }
      : { ...allEditedForms };

    try {
      setSaving(true);

      const analyses = [];

      for (const analysisId in updatedAllEditedForms) {
        const form = updatedAllEditedForms[analysisId];
        const analysis = sampleAnalyses.find(a => a.analysis_id == analysisId);
        if (!analysis) continue;

        const results = [];

        for (const c of analysis.components || []) {
          const entry = form[c.id] || {};
          const ctype = (c.type || "").toLowerCase();

          let payloadItem = {
            component_id: c.id,
            remarks: entry.remarks || "",
            authorization_flag: entry.authorization_flag || false,
            authorization_remark: entry.authorization_remark || "",
          };
          if (entry.result_id) payloadItem.id = entry.result_id;

          if (ctype === "numeric" && entry.numeric_value !== "" && entry.numeric_value !== null) {
            payloadItem.numeric_value = parseFloat(entry.numeric_value);
            payloadItem.value = String(entry.numeric_value);
          } else if (ctype === "list" && entry.list_value) {
            payloadItem.value = entry.list_value;
          } else if (entry.value) {
            payloadItem.value = entry.value;
          }

          if (
            payloadItem.value !== undefined ||
            payloadItem.numeric_value !== undefined ||
            payloadItem.remarks ||
            payloadItem.authorization_flag
          ) {
            results.push(payloadItem);
          }
        }

        if (results.length > 0) {
          analyses.push({ analysis_id: parseInt(analysisId), results });
        }
      }

      if (analyses.length === 0) {
        toast.info("No data to save.");
        setSaving(false);
        return;
      }

      const payload = { comment: messageComment, analyses };
      const res = await apiClient.post(
        `entries/${selectedSample.id}/analysis/submit/`,
        payload
      );

      if (res.ok) {
        toast.success("All results saved successfully");

        setAllEditedForms(updatedAllEditedForms);

        if (closeAfter) {
          setSelectedAnalysis(null);
          setComponentForm({});
        } else if (selectedAnalysis) {
          const updatedResults = await fetchAnalysisResults(selectedAnalysis.analysis_id);
          initFormForAnalysis(selectedAnalysis, updatedResults);
        }
      } else {
        toast.error(extractErrorMessage(res?.data) || "Failed to save results");
      }
    } catch (err) {
      toast.error(err?.message || "Failed to save results");
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchChange = async (componentId, value) => {
    if (!selectedSample?.id || !selectedAnalysis?.analysis_id) return;
    setLoading(true);
    try {
      const res = await apiClient.patch(
        `entries/${selectedSample.id}/analysis/${selectedAnalysis?.analysis_id}/submit/`,
        { component_id: componentId, authorization_flag: value }
      );
      if (!res.ok) {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to update authorization"
        );
        return;
      }
      updateComponentValue(componentId, "authorization_flag", value);
      toast.success("Authorization updated successfully");
    } catch (err) {
      toast.error(err?.message || "Failed to update authorization");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveComment = async () => {
    setLoading(true);
    try {
      const res = await apiClient.post(`requests/${id}/comment/`, {
        comment: messageComment,
      });
      if (!res.ok) {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to update authorization"
        );
        return;
      }
      toast.success("Comment updated successfully");
    } catch (err) {
      toast.error(err?.message || "Failed to update authorization");
    } finally {
      setLoading(false);
    }
  };

  const samplesColumns = [
    {
      field: "form_name",
      headerName: "Sample Form",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 150,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1}>
          <IconButton
            className="bg_success"
            size="small"
            onClick={() => handleSelectSample(params.row)}
          >
            <FaEye />
          </IconButton>
        </Box>
      ),
    },
  ];

  const analysesColumns = [
    {
      field: "analysis_name",
      headerName: "Analysis",
      minWidth: 150,
      flex: 1,
    },
    {
      field: "actions",
      headerName: "Action",
      minWidth: 150,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" height="100%" gap={1}>
          <IconButton
            className="bg_success"
            size="small"
            onClick={() => handleRowClick(params)}
          >
            <FaEye />
          </IconButton>
          <IconButton className="bg_primary" size="small">
            <FaCheck />
          </IconButton>
          <IconButton
            className="bg_danger"
            size="small"
            onClick={() => console.log("Delete", params.row)}
          >
            <RxCross2 />
          </IconButton>
        </Box>
      ),
    },
  ];

  return (
    <div className="">
      {loading && <LoadingOverlay />}

      <div className="flex justify-between flex-wrap pb-3">
        <div>
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold mb-2 text-2xl leading-none tracking-normal align-bottom">
              Request Details
            </h1>
            {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
              View request info, its samples, and enter analysis results.
            </p> */}
          </div>
        </div>
      </div>

      <div className="bg_primary text-white rounded-lg p-4 flex justify-between gap-4 flex-wrap items-center">
        <h2 className="text-xl font-bold">Request ID: {id}</h2>
        <div className="flex flex-col">
          <span className="text-sm opacity-90">Status</span>
          <span className="bg_success text-white font-semibold px-2 py-1 rounded-xl text-sm w-fit ml-auto">
            {requestEntry?.status}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm opacity-90">Logged By</span>
          <span className="font-semibold">{requestEntry?.logged_by_name}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm opacity-90">Logged On</span>
          <span className="font-semibold">{requestEntry?.created_at}</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mt-4">
        <div className="flex flex-col">
          <span className="text_primary">Request Form</span>
          <span className="font-semibold">{requestEntry?.form_name}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Request ID</span>
          <span className="font-semibold">{requestEntry?.id}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Samples</span>
          <span className="font-semibold">{samples?.length || 0}</span>
        </div>
      </div>

      <div className="bg-gray-200 rounded-lg p-4 relative border-2 my-4">
        <TextField
          fullWidth
          label="Add Comment"
          placeholder="Type Here"
          multiline
          rows={3}
          InputLabelProps={{ shrink: true }}
          variant="outlined"
          value={messageComment}
          onChange={(e) => setMessageComment(e.target.value)}
        />
        <span className="absolute right-0 top-0">
          <IconButton className="bg_primary" size="small" disabled>
            <FaEdit />
          </IconButton>
        </span>
        <button
          className="bg_success text-white px-4 py-2 rounded shadow mt-4 ms-auto block"
          onClick={() => handleSaveComment()}
          disabled={loading}
        >
          Save
        </button>
      </div>
      <div className="bg-white rounded-2xl p-3">
        <div className="mb-2">
          <h2 className="text-lg font-semibold">Samples</h2>
          <p className="text-sm text-gray-600">
            Click the eye icon to view analyses for a sample.
          </p>
        </div>
        <TableMui
          rows={samples}
          columns={samplesColumns}
          rowCount={samplesRowCount}
          paginationModel={samplesPaginationModel}
          onPaginationModelChange={setSamplesPaginationModel}
          paginationMode="server"
        />
      </div>
      <div className="grid grid-cols-3 gap-4 mt-4">
        {selectedSample && (
          <div className="bg-white rounded-2xl p-3">
            <div className="mb-2">
              <h2 className="text-lg font-semibold">
                Analyses for Sample #{selectedSample?.id}
              </h2>
              <p className="text-sm text-gray-600">
                Select an analysis to enter results.
              </p>
            </div>
            <TableMui
              rows={sampleAnalyses}
              columns={analysesColumns}
              pageSize={5}
            />
          </div>
        )}

        {selectedAnalysis && (
          <div className="col-span-2">
            <div className="bg-white rounded-2xl p-3">
              <div className="mb-3">
                <h2 className="text-lg font-semibold">
                  Result Entry - {selectedAnalysis.analysis_name}
                </h2>
                <p className="text-sm text-gray-600">
                  Enter values and remarks for each component.
                </p>
              </div>
              <div className="flex flex-col gap-4">
                {selectedAnalysis.components?.map((c) => {
                  const ctype = (c.type || "").toLowerCase();
                  const label = `${c.name}${
                    c.unit?.name ? ` (Unit: ${c.unit.name})` : ""
                  }`;
                  const entry = componentForm[c.id] || {};
                  const num = parseFloat(entry.numeric_value);
                  const isNum = !isNaN(num);
                  const hasMin = typeof c.minimum === "number";
                  const hasMax = typeof c.maximum === "number";
                  const inRange = isNum && ((!hasMin || num >= c.minimum) && (!hasMax || num <= c.maximum));
                  const outOfRange = isNum && !inRange;
                  return (
                    <div key={c.id} className="flex gap-4 items-start">
                      <div className="flex-1">
                        {ctype === "numeric" ? (
                          <TextField
                            disabled={c?.calculated}
                            fullWidth
                            type="number"
                            label={label}
                            value={entry.numeric_value ?? ""}
                            onChange={(e) =>
                              updateComponentValue(
                                c.id,
                                "numeric_value",
                                e.target.value
                              )
                            }
                            inputProps={{
                              step: getStep(c.decimal_places),
                            }}
                            required={!!c.required && !c.calculated}
                            helperText={
                              typeof c.minimum === "number" &&
                              typeof c.maximum === "number"
                                ? `Range: ${c.minimum} - ${c.maximum}${
                                    typeof c.decimal_places === "number"
                                      ? `, decimals: ${c.decimal_places}`
                                      : ""
                                  }`
                                : typeof c.decimal_places === "number"
                                ? `Decimals: ${c.decimal_places}`
                                : ""
                            }
                            InputLabelProps={{ shrink: true }}
                            sx={{
                              '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': {
                                borderColor: outOfRange ? '#dc2626' : inRange ? '#16a34a' : undefined,
                              },
                              '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
                                borderColor: outOfRange ? '#dc2626' : inRange ? '#16a34a' : undefined,
                              },
                              '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
                                borderColor: outOfRange ? '#dc2626' : inRange ? '#16a34a' : undefined,
                              },
                            }}
                          />
                        ) : ctype === "list" ? (
                          <TextField
                            disabled={c?.calculated}
                            fullWidth
                            select
                            label={label}
                            value={entry.list_value ?? ""}
                            onChange={(e) =>
                              updateComponentValue(
                                c.id,
                                "list_value",
                                e.target.value
                              )
                            }
                            required={!!c.required && !c.calculated}
                            InputLabelProps={{ shrink: true }}
                          >
                            <MenuItem value="">Select</MenuItem>
                            {(c.choices || entry.spec_limits || []).map(
                              (opt, idx) => (
                                <MenuItem key={idx} value={opt}>
                                  {String(opt)}
                                </MenuItem>
                              )
                            )}
                          </TextField>
                        ) : (
                          <TextField
                            disabled={c?.calculated}
                            fullWidth
                            type="text"
                            label={label}
                            value={entry.value ?? ""}
                            onChange={(e) =>
                              updateComponentValue(
                                c.id,
                                "value",
                                e.target.value
                              )
                            }
                            required={!!c.required && !c.calculated}
                            InputLabelProps={{ shrink: true }}
                          />
                        )}
                      </div>
                      <div className="">
                        <Tooltip title={entry.remarks || "N/A"}>
                          <button
                            className="bg_primary MuiIconButton-sizeSmall"
                            size="small"
                            onClick={(e) => {
                              handleOpen(e, {
                                value: entry?.remarks,
                                id: c?.id,
                                name: "remarks",
                              });
                              setShowCommentModal(true);
                            }}
                          >
                            <Comment />
                          </button>
                        </Tooltip>
                      </div>
                      <div className="w-[20%]">
                        <Switch
                          checked={entry.authorization_flag}
                          onChange={(e) =>
                            handleSwitchChange(c.id, e.target.checked)
                          }
                        />
                        <Tooltip title={entry.authorization_remark || "N/A"}>
                          <button
                            className="bg_primary MuiIconButton-sizeSmall"
                            style={{
                              pointerEvents:
                                !entry.authorization_flag && "none",
                            }}
                            size="small"
                            disabled={!entry.authorization_flag}
                            onClick={(e) => {
                              handleOpen(e, {
                                value: entry?.authorization_remark,
                                id: c?.id,
                                name: "authorization_remark",
                              });
                              setShowCommentModal(true);
                            }}
                          >
                            <Comment />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-5">
              <button
                className="bg_primary text-white px-4 py-2 rounded shadow"
                onClick={() => handleSave(false)}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                className="bg_danger text-white px-4 py-2 rounded shadow"
                onClick={() => {
                  setSelectedAnalysis(null);
                  setComponentForm({});
                  navigate(-1)
                }}
              >
                Cancel
              </button>
              <button
                className="bg-gray-200 text-black px-4 py-2 rounded shadow"
                onClick={() => handleSave(true)}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save and close"}
              </button>
            </div>
          </div>
        )}
      </div>

      {showCommentModal && (
        <CommentModal
          show={showCommentModal}
          onHide={handleClose}
          currentComment={currentComment}
          updateComponentValue={updateComponentValue}
          sampleId={selectedSample?.id}
          analysisId={selectedAnalysis?.analysis_id}
        />
      )}
    </div>
  );
};

export default RequestDetails;
