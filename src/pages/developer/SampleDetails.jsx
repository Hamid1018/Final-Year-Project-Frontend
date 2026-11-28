import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  TextField,
  MenuItem,
  InputAdornment,
  Tooltip,
  Switch,
  FormHelperText,
} from "@mui/material";
import { FaCheck, FaEdit, FaEye, FaFilePdf } from "react-icons/fa";
import {
  Comment,
  DeleteOutline,
  ModeCommentOutlined,
} from "@mui/icons-material";
import TableMui from "../../mui/TableMui";
import { RxCross1, RxCross2 } from "react-icons/rx";
import SampleFormsModal from "../../components/modals/SampleFormsModal";
import AuthorizationModal from "../../components/modals/AuthorizationModal";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import CommentModal from "../../components/modals/CommentModal";
import { store } from "../../redux/store";
import usePermission from "../../hooks/usePermission";
import { Navigate } from "react-router-dom";

const SampleDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { canView, canEdit } = usePermission("app_dynamicformentry");
  
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }
  
  const [show, setShow] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [showauthorizationModal, setShowAuthorizationModal] = useState(false);
  const [messageComment, setMessageComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [sampleEntry, setSampleEntry] = useState(null);
  const [sampleAnalyses, setSampleAnalyses] = useState([]);
  const [analysesRowCount, setAnalysesRowCount] = useState(0);
  const [analysesPaginationModel, setAnalysesPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [componentForm, setComponentForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [currentComment, setCurrentComment] = useState(null);
  const [allEditedForms, setAllEditedForms] = useState({});
  const [showFormFields, setShowFormFields] = useState(false);
  const [showPrintMenu, setShowPrintMenu] = useState(false);

  const getDisplayOrder = (item) => {
    const value = Number(item?.display_order);
    return Number.isFinite(value) ? value : 0;
  };

  const handleOpen = (event, commentData) => {
    setShowCommentModal(event.currentTarget); // button that was clicked
    setCurrentComment(commentData); // pass which comment to edit
    console.log(commentData, "pp")
  };

  const handleClose = () => {
    setShowCommentModal(null);
    setCurrentComment(null);
  };
  const fetchLookups = async () => {
    setLoading(true);
    try {
      const [sampleFormRes, sampleAnalysisRes] = await Promise.all([
        apiClient.get(`sample-entries/${id}/`),
        apiClient.get(`entries/${id}/analyses/?all=true`),
      ]);

      if (!sampleFormRes.ok) return toast.error(extractErrorMessage(sampleFormRes?.data));
      if (!sampleAnalysisRes.ok) return toast.error(extractErrorMessage(sampleAnalysisRes?.data));

      const sampleEntryData = sampleFormRes.data;
      const analysesPayload = sampleAnalysisRes.data || {};
      const analysesData = analysesPayload.analyses || analysesPayload.results || [];

      setAnalysesRowCount(Number(analysesPayload.total_records || analysesData.length || 0));
      setSampleEntry(sampleEntryData);
      setMessageComment(sampleEntryData?.comment || "");

      // ✅ Create attachment map from sample-entries API
      const attachmentMap =
        sampleEntryData?.analyses_data?.reduce((acc, analysis) => {
          acc[analysis.analysis_id] = analysis.attachments || [];
          return acc;
        }, {}) || {};

      // ✅ Fetch results for ALL analyses to populate the flat form
      const fullForm = {};
      const resultsPromises = analysesData.map(a =>
        apiClient.get(`entries/${id}/analysis/${a.analysis_id}/submit/`)
      );

      const allResultsRes = await Promise.all(resultsPromises);

      const mergedAnalyses = analysesData.map((analysis, index) => {
        const results = allResultsRes[index].ok ? allResultsRes[index].data.results : [];

        analysis?.components?.forEach((c) => {
          const result = results.find((r) => r.sample_component === c.id) || {};
          const ctype = (c.type || "").toLowerCase();
          fullForm[c.id] = {
            type: c.type,
            value: result.value || "",
            numeric_value: result.numeric_value ?? "",
            list_value: ctype === "list" && result.value ? result.value : "",
            remarks: result.remarks || "",
            result_id: result.id || null,
            authorization_flag: result.authorization_flag || false,
            authorization_remark: result.authorization_remark || "",
            // Store parent analysis_id for context in Modal/APIs
            parent_analysis_id: analysis.analysis_id,
            acceptance_criteria: c.acceptance_criteria,
            specifications: c.specifications,
          };
        });

        // ✅ Merge attachments into analysis object
        return {
          ...analysis,
          attachments: attachmentMap[analysis.analysis_id] || [],
        };
      });

      const sortedAnalyses = [...mergedAnalyses].sort(
        (a, b) => getDisplayOrder(a) - getDisplayOrder(b)
      );

      setComponentForm(fullForm);
      setSampleAnalyses(sortedAnalyses);

    } catch (err) {
      toast.error(err?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLookups();
  }, [analysesPaginationModel]);

  const fetchAnalysisResults = async (analysisId) => {
    setLoading(true);
    try {
      const res = await apiClient.get(
        `entries/${id}/analysis/${analysisId}/submit/`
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
      const result = results.find((r) => r.sample_component === c.id) || {};
      const ctype = (c.type || "").toLowerCase();
      initial[c.id] = {
        type: c.type,
        value: result.value || "",
        numeric_value: result.numeric_value ?? "",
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

    // Load from allEditedForms if already edited, else fetch fresh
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

  const handleSwitchChange = async (analysisId, componentId, value) => {
    setLoading(true);
    try {
      const res = await apiClient.patch(
        `entries/${id}/analysis/${analysisId}/submit/`,
        { component_id: componentId, authorization_flag: value }
      );
      if (!res.ok) {
        toast.error(extractErrorMessage(res?.data) || "Update failed");
        return;
      }
      updateComponentValue(componentId, "authorization_flag", value);
      toast.success("Authorization updated");
    } catch (err) {
      toast.error(err?.message || "Error updating authorization");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (closeAfter = false) => {
    try {
      setSaving(true);
      const analysesPayload = [];

      // Validate required fields first
      let hasErrors = false;
      const errors = [];

      // Group components by their parent analysis
      sampleAnalyses.forEach((analysis) => {
        const results = [];
        analysis.components?.forEach((c) => {
          const entry = componentForm[c.id];
          if (!entry) return;

          // Check if required field is empty
          const ctype = (c.type || "").toLowerCase();
          let value = null;
          
          if (ctype === "numeric") {
            value = entry.numeric_value;
          } else if (ctype === "list") {
            value = entry.list_value;
          } else {
            value = entry.value;
          }

          if (c.required && (value === "" || value === null || value === undefined)) {
            hasErrors = true;
            errors.push(`${c.name} is required`);
          }

          let payloadItem = {
            component_id: c.id,
            remarks: entry.remarks || "",
            authorization_flag: entry.authorization_flag || false,
            authorization_remark: entry.authorization_remark || "",
          };

          if (ctype === "numeric" && entry.numeric_value !== "" && entry.numeric_value !== null) {
            const numValue = parseFloat(entry.numeric_value);
            if (isNaN(numValue)) {
              hasErrors = true;
              errors.push(`${c.name} must be a valid number`);
            // } else if ((c.minimum != null && numValue < c.minimum) || (c.maximum != null && numValue > c.maximum)) {
            //   hasErrors = true;
            //   errors.push(`${c.name} must be between ${c.minimum ?? "-∞"} and ${c.maximum ?? "∞"}`);
            } else {
              payloadItem.numeric_value = numValue;
              payloadItem.value = String(entry.numeric_value);
            }
          } else if (ctype === "list" && entry.list_value) {
            payloadItem.value = entry.list_value;
          } else if (entry.value) {
            payloadItem.value = entry.value;
          }

          results.push(payloadItem);
        });

        if (results.length > 0) {
          analysesPayload.push({
            analysis_id: analysis.analysis_id,
            results,
          });
        }
      });

      // If there are validation errors, show them and stop
      if (hasErrors) {
        toast.error(`Please fill all required fields:\n${errors.join("\n")}`);
        return;
      }

      const res = await apiClient.post(`entries/${id}/analysis/submit/`, {
        comment: messageComment,
        save_and_authorize: Boolean(!closeAfter),
        analyses: analysesPayload,
      });

      if (res.ok) {
        toast.success("All saved");
        if (closeAfter) navigate(-1);
        else fetchLookups(); // Refresh data
      } else {
        toast.error(extractErrorMessage(res?.data));
      }
    } catch (err) {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      field: "analysis_name",
      headerName: "Analysis Name",
      minWidth: 150,
      flex: 1,
      renderCell: (params) => (
        <span
          className={selectedAnalysis?.analysis_id === params.row.analysis_id
            ? "text_primary font-semibold"
            : ""}
        >
          {params.value}
        </span>
      ),
    },
    {
      field: "analysis_status",
      headerName: "Analysis Status",
      minWidth: 150,
      flex: 1,
      renderCell: (params) => (
        <span className="bg_success text-white font-semibold px-2 py-1 rounded-xl text-sm w-fit">
          {params.value}
        </span>
      ),
    },
    {
      field: "action",
      headerName: "Action",
      minWidth: 200,
      flex: 1,
      sortable: false,
      filterable: false,
      renderCell: (params) => {
        const attachments = params.row?.attachments || [];
        return (
          <Box sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            overflowX: "auto",
            maxWidth: "100%",
          }}>
            <IconButton
              className="bg_success"
              size="small"
              onClick={() => handleRowClick(params)}
            >
              <FaEye />
            </IconButton>
            {attachments.map((file) => (
              <Box
                key={file.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5,
                  cursor: "pointer",
                  padding: "2px 6px",
                  borderRadius: "6px",
                  background: "#f3f3f3",
                  "&:hover": { background: "#e5e5e5" },
                }}
                onClick={() => window.open(file.file, "_blank")}
              >
                <FaFilePdf />
                <span style={{ fontSize: 12 }}>
                  {file.name}
                </span>
              </Box>
            ))}
            {/* <IconButton
            className="bg_danger"
            size="small"
            onClick={() => console.log("Delete", params.row)}
          >
            <RxCross2 />
          </IconButton> */}
          </Box>
        )
      },
    },
  ];

  const [pendingAction, setPendingAction] = useState(null);

  const handleActionClick = (action) => {
    setPendingAction(action);
    setShowAuthorizationModal(true);
  };

  const handleStatusUpdate = async ({ reason, password }) => {
    if (!pendingAction) return;
    
    setLoading(true);
    try {
      const response = await apiClient.post(`sample-entries/update_status/`, {
        ids: [id],
        status: pendingAction,
        reason: reason,
        password: password,
      });
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        return;
      }
      setSampleEntry(response?.data);
      toast.success("Status updated successfully");
      navigate(-1)
    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
      throw error;
    } finally {
      setLoading(false);
      setPendingAction(null);
    }
  };

  // const handleSwitchChange = async (componentId, value) => {
  //   setLoading(true);
  //   try {
  //     const res = await apiClient.patch(
  //       `entries/${id}/analysis/${selectedAnalysis?.analysis_id}/submit/`,
  //       { component_id: componentId, authorization_flag: value }
  //     );
  //     if (!res.ok) {
  //       toast.error(
  //         extractErrorMessage(res?.data) || "Failed to fetch results"
  //       );
  //       return;
  //     }
  //     updateComponentValue(componentId, "authorization_flag", value);
  //     toast.success("Authorization updated successfully");
  //   } catch (err) {
  //     toast.error(err?.message || "Failed to fetch results");
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const handlePrintOption = async (status) => {
    setLoading(true);
    setShowPrintMenu(false);
    try {
      const token = store?.getState()?.auth?.token;
      const response = await apiClient.axiosInstance.get(`samples/qc-label-pdf/?sample_id=${id}&status=${status}`, {
        responseType: "blob",
        headers: {
          Authorization: `Token ${token}`,
        },
      });

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");

    } catch (error) {
      const errMsg = error
        ? error.message
        : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const orderedAnalyses = [...sampleAnalyses].sort(
    (a, b) => getDisplayOrder(a) - getDisplayOrder(b)
  );

  return (
    <div className="">
      {loading && <LoadingOverlay />}
      <div className="flex justify-between flex-wrap pb-3">
        <div>
          <div className="mb-2">
            <h1 className="font-tt-chocolates font-semibold mb-2 text-2xl leading-none tracking-normal align-bottom">
              Result Entry
            </h1>
            {/* <p className="font-tt-chocolates font-medium text-[14px] leading-none tracking-normal align-bottom text-gray-600">
              Track sprint execution, backlog quality, and scope evolution.
            </p> */}
          </div>
        </div>
      </div>

      <div className="bg_primary text-white rounded-lg p-4 flex justify-between items-center">
        <h2 className="text-xl font-bold">Sample ID: {id}</h2>
        <div className="flex gap-3">
          <div className="relative">
            <button
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow-md transition-colors flex items-center gap-2"
              onClick={() => setShowPrintMenu(prev => !prev)}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              QC Label

            </button>

            {/* Dropdown Menu */}
            {showPrintMenu && (
              <>
                {/* Backdrop to close when clicking outside */}
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowPrintMenu(false)}
                />

                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 z-20 overflow-hidden">
                  <div className="py-1">
                    <button
                      className={`w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 ${sampleEntry?.status !== "rejected" ? "opacity-50 cursor-not-allowed!" : ""}`}
                      onClick={() => handlePrintOption('rejected')}
                      style={{pointerEvents: sampleEntry?.status !== "rejected" ? "none" : "auto"}}
                    >
                      <span className="text-red-600">Reject</span>
                      {/* <span className="text-gray-500 text-xs ml-auto">(Recommended)</span> */}
                    </button>

                    <button
                      className={`w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 ${sampleEntry?.status !== "release" ? "opacity-50 cursor-not-allowed!" : ""}`}
                      onClick={() => handlePrintOption('release')}
                      style={{pointerEvents: sampleEntry?.status !== "release" ? "none" : "auto"}}
                    >
                      <span className="text-green-600">Release</span>
                      {/* <span className="text-gray-400 text-xs ml-auto">.xlsx</span> */}
                    </button>

                    <button
                      className={`w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 ${sampleEntry?.status !== "hold" ? "opacity-50 cursor-not-allowed!" : ""}`}
                      onClick={() => handlePrintOption('hold')}
                      style={{pointerEvents: sampleEntry?.status !== "hold" ? "none" : "auto"}}
                    >
                      <span className="text_warning">Hold</span>
                      {/* <span className="text-gray-400 text-xs ml-auto">.csv</span> */}
                    </button>

                    <button
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 border-t border-gray-100 mt-1 pt-1"
                      onClick={() => handlePrintOption('default')}
                    >
                      <span className="text-black">default</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          <button
            className={`bg_light_warning text-black px-4 py-2 rounded shadow ${sampleEntry?.status !== "completed" ? "opacity-50 cursor-not-allowed!" : ""}`}
            onClick={() => handleActionClick("hold")}
          disabled={sampleEntry?.status !== "completed"}
          >
            Hold
          </button>
          {/* <button
            className={`bg_light_danger text-black px-4 py-2 rounded shadow`}
            onClick={() => handleActionClick("unhold")}
          // disabled={sampleEntry?.status !== "completed"}
          >
            Un Hold
          </button> */}
          <button
            className={`bg_success text-white px-4 py-2 rounded shadow ${sampleEntry?.status !== "completed" && sampleEntry?.status !== "hold" ? "opacity-50 cursor-not-allowed!" : ""}`}
            onClick={() => handleActionClick("release")}
            disabled={sampleEntry?.status !== "completed" && sampleEntry?.status !== "hold"}
          >
            Release
          </button>
          <button
            className={`bg_danger text-white px-4 py-2 rounded shadow ${sampleEntry?.status !== "completed" && sampleEntry?.status !== "hold" ? "opacity-50 cursor-not-allowed!" : ""}`}
            onClick={() => handleActionClick("rejected")}
            disabled={sampleEntry?.status !== "completed" && sampleEntry?.status !== "hold"}
          >
            Reject
          </button>
          <button className="bg-white text-black px-4 py-2 rounded shadow" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="bg_warning text-black px-4 py-2 rounded shadow" onClick={() => setShowFormFields(prev => !prev)}>
            {showFormFields ? "Hide Form Fields" : "Show Form Fields"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mt-4">
        <div className="flex flex-col">
          <span className="text_primary">Sample Form</span>
          <span className="font-semibold">{sampleEntry?.form_name}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Sample Text ID</span>
          <span className="font-semibold">{sampleEntry?.sample_text_id}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Status</span>
          <span className="bg_success text-white font-semibold px-2 py-1 rounded-xl text-sm w-fit">
            {sampleEntry?.status}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Parent Sample Text ID</span>
          <span className="font-semibold">{sampleEntry?.parent_sample_text_id}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Follow-up</span>
          <span className="font-semibold">{sampleEntry?.is_followup ? "Yes" : "No"}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Logged By</span>
          <span className="font-semibold">{sampleEntry?.logged_by_name}</span>
        </div>
        <div className="flex flex-col">
          <span className="text_primary">Logged On</span>
          <span className="font-semibold">{formatDate(sampleEntry?.created_at, "MMM DD, YYYY hh:mma")}</span>
        </div>
        <hr className=" col-span-4" />
        {/* 🔥 Dynamic fields */}
        {showFormFields && Object.entries(sampleEntry?.data || {})
          .filter(([key]) => key !== "form_id") // optional: hide unwanted keys
          .map(([key, value]) => (
            <div key={key} className="flex flex-col">
              <span className="text_warning">{key}</span>
              <span className="font-semibold">{value ?? "-"}</span>
            </div>
          ))}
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
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* <TableMui
          rows={sampleAnalyses}
          columns={columns}
          rowCount={analysesRowCount}
          paginationModel={analysesPaginationModel}
          onPaginationModelChange={setAnalysesPaginationModel}
          paginationMode="server"
        /> */}

        <div className="col-span-3 flex flex-col gap-1 bg-white rounded-2xl p-2 shadow-sm">
          {/* Header Row */}
          <div className="flex gap-4 px-4 py-2 bg-gray-100 rounded-t-lg text-xs font-bold text-gray-500 uppercase">
            <div className="w-[20%]">Analysis</div>
            <div className="w-[200px]">Attachments</div>
            <div className="w-[120px]">Status</div>
            <div className="flex-1">Component & Entry</div>
            <div className="w-[150px]">Acceptance Criteria</div>
            <div className="w-[80px] text-center">Remarks</div>
            <div className="w-[120px] text-center">Authorization</div>
          </div>

          <div className="flex flex-col">
            {orderedAnalyses.flatMap((analysis) => {
              const analysisComponents = analysis.components || [];
              const attachments = analysis.attachments || [];

              return analysisComponents.map((c, index) => {
                const entry = componentForm[c.id] || {};
                const ctype = (c.type || "").toLowerCase();

                const specsText = c.specifications?.length > 0 ? `Specs: ${c.specifications?.join(", ")}` : "";
                const rangeText = (c.minimum != null || c.maximum != null) ? `Range: ${c.minimum ?? "-∞"} - ${c.maximum ?? "∞"}` : "";
                const combinedHelper = ctype === "numeric"
                  ? [rangeText].filter(Boolean).join(", ")
                  : specsText;

                let fieldValue = "";
                if (ctype === "numeric") {
                  fieldValue = entry.numeric_value ?? "";
                } else if (ctype === "list") {
                  fieldValue = entry.list_value ?? "";
                } else {
                  fieldValue = entry.value ?? "";
                }

                const specsMatch = ctype !== "numeric" && fieldValue !== "" && c.specifications?.length > 0 && c.specifications?.includes(String(fieldValue));
                const specsNotMatch = ctype !== "numeric" && fieldValue !== "" && c.specifications?.length > 0 && !specsMatch;
                const numericValue = ctype === "numeric" ? parseFloat(entry.numeric_value) : NaN;
                const numericOutOfRange = ctype === "numeric" && !isNaN(numericValue) && ((c.minimum != null && numericValue < c.minimum) || (c.maximum != null && numericValue > c.maximum));
                const numericInRange = ctype === "numeric" && !isNaN(numericValue) && !numericOutOfRange && fieldValue !== "";

                return (
                  <div key={c.id} className="flex gap-4 items-start px-4 py-1 border-b border-gray-50 hover:bg-blue-50/30">
                    <div className="w-[20%] font-medium text-gray-700 pt-2">
                      {index === 0 ? analysis.analysis_name : ""}
                    </div>
                    
                    {/* Attachments Column */}
                    <div className="w-[200px] pt-2 flex flex-wrap gap-1 overflow-x-auto">
                      {attachments.map((file) => (
                        <Box
                          key={file.id}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                            cursor: "pointer",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            background: "#f3f3f3",
                            "&:hover": { background: "#e5e5e5" },
                          }}
                          onClick={() => window.open(file.file, "_blank")}
                        >
                          <FaFilePdf className="text-red-600" />
                          <span style={{ fontSize: 11, color: "#333" }}>
                            {file.name}
                          </span>
                        </Box>
                      ))}
                    </div>

                    <div className="w-[120px] pt-2">
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">{analysis.analysis_status}</span>
                    </div>

                    <div className="flex-1 flex items-start gap-3">
                      <span className="text-gray-400 pt-2"></span>
                      <div className="flex-1">
                        {ctype === "numeric" ? (
                          <TextField
                            disabled={c.calculated}
                            size="small" fullWidth type="number"
                            label={`${c.name} (${c.unit?.name || ''})`}
                            value={entry.numeric_value ?? ""}
                            onChange={(e) => updateComponentValue(c.id, "numeric_value", e.target.value)}
                            sx={{ '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': { borderColor: numericOutOfRange ? '#dc2626' : numericInRange ? '#16a34a' : undefined } }}
                            helperText={combinedHelper}
                            required={c.calculated ? false : c.required}
                          />
                        ) : ctype === "list" ? (
                          <TextField
                            disabled={c.calculated}
                            size="small" select fullWidth label={c.name}
                            value={entry.list_value ?? ""}
                            onChange={(e) => updateComponentValue(c.id, "list_value", e.target.value)}
                            required={c.calculated ? false : c.required}
                            helperText={combinedHelper}
                            sx={{ '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': { borderColor: specsNotMatch ? '#dc2626' : specsMatch ? '#16a34a' : undefined } }}
                          >
                            <MenuItem value="">Select</MenuItem>
                            {c.choices?.map((opt, i) => <MenuItem key={i} value={opt}>{String(opt)}</MenuItem>)}
                          </TextField>
                        ) : (
                          <TextField 
                            disabled={c.calculated}
                            size="small" 
                            fullWidth 
                            label={c.name}
                            value={entry.value ?? ""} 
                            onChange={(e) => updateComponentValue(c.id, "value", e.target.value)}
                            required={c.calculated ? false : c.required}
                            helperText={combinedHelper}
                            sx={{ '& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline': { borderColor: specsNotMatch ? '#dc2626' : specsMatch ? '#16a34a' : undefined } }}
                          />
                        )}
                        <div className="flex gap-1">
                        <FormHelperText className="ps-3"> Remarks: {entry.remarks || "N/A"},</FormHelperText>
                        <FormHelperText className="ps-3"> Authorization Remarks: {entry.authorization_remark || "N/A"}</FormHelperText>
                        </div>
                      </div>
                    </div>

                    <div className="w-[150px] pt-2">
                      <span className="">{entry.acceptance_criteria}</span>
                    </div>

                     <div className="w-[80px] flex justify-center pt-1">
                      <Tooltip title={entry.remarks || "N/A"}>
                        <IconButton size="small" className="bg_primary" onClick={(e) => {
                          handleOpen(e, { value: entry?.remarks, id: c.id, name: "remarks", analysisId: analysis.analysis_id });
                          setShowCommentModal(true);
                        }}>
                          <Comment fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>

                    <div className="w-[120px] flex items-center justify-end gap-1 pt-1">
                      <Switch size="small" checked={!!entry.authorization_flag} onChange={(e) => handleSwitchChange(analysis.analysis_id, c.id, e.target.checked)} />
                       <Tooltip title={entry.authorization_remark || "N/A"}>
                        <IconButton size="small" disabled={!entry.authorization_flag} className="bg_primary" onClick={(e) => {
                          handleOpen(e, { value: entry?.authorization_remark, id: c.id, name: "authorization_remark", analysisId: analysis.analysis_id });
                          setShowCommentModal(true);
                        }}>
                          <Comment fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div> 
                  </div>
                );
              });
            })}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-4 mt-5">
        <button
          className="bg_primary text-white px-4 py-2 rounded shadow"
          onClick={() => handleSave(false)}
          disabled={saving || orderedAnalyses.length < 1}
        >
          {saving ? "Saving..." : "Save and Authorize"}
        </button>
        <button
          className="bg_danger text-white px-4 py-2 rounded shadow"
          onClick={() => {
            setSelectedAnalysis(null);
            setComponentForm({});
            setAllEditedForms({});
            navigate(-1);
          }}
        >
          Cancel
        </button>
        <button
          className="bg-gray-200 text-black px-4 py-2 rounded shadow"
          onClick={() => handleSave(true)}
          disabled={saving || orderedAnalyses.length < 1}
        >
          {saving ? "Saving..." : "Save and close"}
        </button>
      </div>

      {show && (
        <SampleFormsModal
          show={show}
          onHide={() => {
            setShow(false);
          }}
          modalMode={modalMode}
        />
      )}
      {showauthorizationModal && (
        <AuthorizationModal
          show={showauthorizationModal}
          onHide={() => {
            setShowAuthorizationModal(false);
            setPendingAction(null);
          }}
          onConfirm={handleStatusUpdate}
        />
      )}
      {showCommentModal && (
        <CommentModal
          show={showCommentModal}
          onHide={handleClose}
          currentComment={currentComment}
          updateComponentValue={updateComponentValue}
          sampleId={id}
          analysisId={currentComment?.analysisId}
        />
      )}
    </div>
  );
};

export default SampleDetails;
