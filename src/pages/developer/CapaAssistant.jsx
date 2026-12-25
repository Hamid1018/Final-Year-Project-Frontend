import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import capaApi from "../../api/capaApi";

const ACTIVE_STORAGE_KEY = "pilims_capa_assistant_active_v1";
const LOG_STORAGE_KEY = "pilims_capa_assistant_log_v1";

const CATEGORY_OPTIONS = [
  { value: "Man", label: "Man (Personnel & Competence)" },
  { value: "Machine", label: "Machine (Equipment & Calibration)" },
  { value: "Method", label: "Method (SOPs & Procedures)" },
  { value: "Material", label: "Material (Reagents & Supplies)" },
  { value: "Measurement", label: "Measurement (Uncertainty & QC)" },
  { value: "Environment", label: "Environment (Lab Conditions)" },
];

const SEVERITY_OPTIONS = ["Low", "Minor", "Major", "Critical"];

const getSeverityColor = (severity) => {
  switch ((severity || "").toLowerCase()) {
    case "critical":
      return "error";
    case "major":
      return "warning";
    case "minor":
      return "info";
    default:
      return "success";
  }
};

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function formatDateShort(isoOrStr) {
  if (!isoOrStr) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }
  const d = new Date(isoOrStr);
  if (Number.isNaN(d.getTime())) return String(isoOrStr);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function CapaAssistant() {
  const savedActive = readJsonStorage(ACTIVE_STORAGE_KEY, null);
  const savedLog = readJsonStorage(LOG_STORAGE_KEY, []);

  // Incident Input State
  const [incidentDescription, setIncidentDescription] = useState(
    savedActive?.incidentDescription || ""
  );
  const [labSection, setLabSection] = useState(savedActive?.labSection || "");
  const [loadingClassify, setLoadingClassify] = useState(false);

  // S1-19: Classification & User Editing State
  const [draft, setDraft] = useState(savedActive?.draft || null);
  const [editedCategory, setEditedCategory] = useState(
    savedActive?.editedCategory || ""
  );
  const [editedSeverity, setEditedSeverity] = useState(
    savedActive?.editedSeverity || ""
  );
  const [reviewerNotes, setReviewerNotes] = useState(
    savedActive?.reviewerNotes || ""
  );
  const [savingClassification, setSavingClassification] = useState(false);

  // S1-28: 5-Whys AI Draft & Inline Editor State
  const [fiveWhysChain, setFiveWhysChain] = useState(
    Array.isArray(savedActive?.fiveWhysChain) ? savedActive.fiveWhysChain : []
  );
  const [loadingWhys, setLoadingWhys] = useState(false);
  const [savingWhys, setSavingWhys] = useState(false);

  // S1-26 & S1-27: Similar Cases & No-Match / Permission State
  const [similarResult, setSimilarResult] = useState(
    savedActive?.similarResult || null
  );
  const [loadingSimilar, setLoadingSimilar] = useState(false);

  // Persistent Log of Analyzed / Saved Cases
  const [caseLog, setCaseLog] = useState(
    Array.isArray(savedLog) ? savedLog : []
  );

  // Persist active state across reloads/navigation
  useEffect(() => {
    try {
      localStorage.setItem(
        ACTIVE_STORAGE_KEY,
        JSON.stringify({
          incidentDescription,
          labSection,
          draft,
          editedCategory,
          editedSeverity,
          reviewerNotes,
          fiveWhysChain,
          similarResult,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [
    incidentDescription,
    labSection,
    draft,
    editedCategory,
    editedSeverity,
    reviewerNotes,
    fiveWhysChain,
    similarResult,
  ]);

  // Persist case log table
  useEffect(() => {
    try {
      localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(caseLog));
    } catch {
      // Ignore storage errors
    }
  }, [caseLog]);

  const upsertCaseLogEntry = ({
    draftObj,
    desc,
    section,
    category,
    severity,
    notes,
    whys,
    similar,
    statusLabel = "Classified",
  }) => {
    const entryId =
      draftObj?.id ||
      `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const newEntry = {
      id: entryId,
      incidentDescription: desc,
      labSection: section || "General",
      draft: draftObj,
      editedCategory: category,
      editedSeverity: severity,
      reviewerNotes: notes,
      fiveWhysChain: whys || [],
      similarResult: similar || null,
      statusLabel,
      confidence: draftObj
        ? Math.round((draftObj.classification_confidence || 0) * 100)
        : 0,
      loggedDate: formatDateShort(draftObj?.created_at || draftObj?.updated_at),
      updatedAt: Date.now(),
    };

    setCaseLog((prev) => {
      const filtered = prev.filter((item) => item.id !== entryId);
      return [newEntry, ...filtered].slice(0, 25);
    });
  };

  const handleLoadLogEntry = (entry) => {
    setIncidentDescription(entry.incidentDescription || "");
    setLabSection(entry.labSection === "General" ? "" : entry.labSection || "");
    setDraft(entry.draft || null);
    setEditedCategory(
      entry.editedCategory ||
        entry.draft?.final_category ||
        entry.draft?.predicted_category ||
        ""
    );
    setEditedSeverity(
      entry.editedSeverity ||
        entry.draft?.final_severity ||
        entry.draft?.predicted_severity ||
        ""
    );
    setReviewerNotes(entry.reviewerNotes || entry.draft?.reviewer_notes || "");
    setFiveWhysChain(
      Array.isArray(entry.fiveWhysChain) ? entry.fiveWhysChain : []
    );
    setSimilarResult(entry.similarResult || null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast.info(`Loaded case "${entry.incidentDescription}"`);
  };

  const handleClearActiveForm = () => {
    localStorage.removeItem(ACTIVE_STORAGE_KEY);
    setIncidentDescription("");
    setLabSection("");
    setDraft(null);
    setEditedCategory("");
    setEditedSeverity("");
    setReviewerNotes("");
    setFiveWhysChain([]);
    setSimilarResult(null);
  };

  // Run AI Classification + Similar Case Retrieval together
  const handleAnalyzeIncident = async (e) => {
    e.preventDefault();
    const cleanDesc = incidentDescription.trim();
    const cleanSection = labSection.trim();

    if (!cleanDesc) {
      toast.warning("Please enter a nonconformity incident description.");
      return;
    }

    setLoadingClassify(true);
    setLoadingSimilar(true);
    setFiveWhysChain([]);

    try {
      const [classifyRes, similarRes] = await Promise.all([
        capaApi.classifyNonconformity({
          incident_description: cleanDesc,
          lab_section: cleanSection,
        }),
        capaApi.retrieveSimilarCases({
          incident_description: cleanDesc,
          lab_section: cleanSection,
          top_k: 4,
        }),
      ]);

      let nextDraft = null;
      let nextCat = "Method";
      let nextSev = "Major";
      let nextNotes = "";
      let nextSimilar = null;

      if (classifyRes.ok && classifyRes.data) {
        nextDraft = classifyRes.data;
        nextCat =
          nextDraft.final_category || nextDraft.predicted_category || "Method";
        nextSev =
          nextDraft.final_severity || nextDraft.predicted_severity || "Major";
        nextNotes = nextDraft.reviewer_notes || "";

        setDraft(nextDraft);
        setEditedCategory(nextCat);
        setEditedSeverity(nextSev);
        setReviewerNotes(nextNotes);
        toast.success("AI classification completed.");
      } else {
        toast.error(
          classifyRes.data?.detail || "Failed to classify nonconformity."
        );
      }

      if (similarRes.ok && similarRes.data) {
        nextSimilar = similarRes.data;
        setSimilarResult(nextSimilar);
      } else {
        nextSimilar = {
          match_found: false,
          message:
            similarRes.data?.detail || "Unable to retrieve similar cases.",
          similar_cases: [],
        };
        setSimilarResult(nextSimilar);
      }

      if (nextDraft) {
        upsertCaseLogEntry({
          draftObj: nextDraft,
          desc: cleanDesc,
          section: cleanSection,
          category: nextCat,
          severity: nextSev,
          notes: nextNotes,
          whys: [],
          similar: nextSimilar,
          statusLabel: "Ready for Review",
        });
      }
    } catch {
      toast.error("Network error while analyzing nonconformity.");
    } finally {
      setLoadingClassify(false);
      setLoadingSimilar(false);
    }
  };

  // S1-19: Save Quality Manager's Category & Severity Overrides
  const handleSaveClassificationEdits = async () => {
    if (!draft?.id) return;
    setSavingClassification(true);
    try {
      const res = await capaApi.updateCapaClassification(draft.id, {
        final_category: editedCategory,
        final_severity: editedSeverity,
        reviewer_notes: reviewerNotes,
      });
      if (res.ok && res.data) {
        setDraft(res.data);
        upsertCaseLogEntry({
          draftObj: res.data,
          desc: incidentDescription.trim(),
          section: labSection.trim(),
          category: editedCategory,
          severity: editedSeverity,
          notes: reviewerNotes,
          whys: fiveWhysChain,
          similar: similarResult,
          statusLabel: "Reviewed",
        });
        toast.success("Classification and severity updates saved.");
      } else {
        toast.error(res.data?.detail || "Failed to save classification edits.");
      }
    } finally {
      setSavingClassification(false);
    }
  };

  // S1-28: Generate 5-Whys AI Draft
  const handleGenerateFiveWhys = async () => {
    if (!draft?.id) return;
    setLoadingWhys(true);
    try {
      const res = await capaApi.generateFiveWhys(draft.id);
      if (res.ok && res.data) {
        const chain = res.data.five_whys_chain || [];
        setFiveWhysChain(chain);
        upsertCaseLogEntry({
          draftObj: draft,
          desc: incidentDescription.trim(),
          section: labSection.trim(),
          category: editedCategory,
          severity: editedSeverity,
          notes: reviewerNotes,
          whys: chain,
          similar: similarResult,
          statusLabel: "5-Whys Drafted",
        });
        toast.success("AI 5-Whys draft generated.");
      } else {
        toast.error(res.data?.detail || "Failed to generate 5-Whys draft.");
      }
    } finally {
      setLoadingWhys(false);
    }
  };

  // S1-28: Inline Edit Handler for Individual Why Step
  const handleWhyStepChange = (index, newValue) => {
    setFiveWhysChain((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, cause: newValue, is_edited_by_user: true }
          : item
      )
    );
  };

  // S1-28: Save Edited 5-Whys Chain
  const handleSaveFiveWhys = async () => {
    if (!draft?.id || fiveWhysChain.length !== 5) return;
    setSavingWhys(true);
    try {
      const res = await capaApi.updateFiveWhysChain(draft.id, fiveWhysChain);
      if (res.ok && res.data) {
        const updatedChain = res.data.five_whys_chain || fiveWhysChain;
        setFiveWhysChain(updatedChain);
        upsertCaseLogEntry({
          draftObj: draft,
          desc: incidentDescription.trim(),
          section: labSection.trim(),
          category: editedCategory,
          severity: editedSeverity,
          notes: reviewerNotes,
          whys: updatedChain,
          similar: similarResult,
          statusLabel: "Root Cause Saved",
        });
        toast.success("5-Whys root cause chain saved.");
      } else {
        toast.error(res.data?.detail || "Failed to save 5-Whys edits.");
      }
    } finally {
      setSavingWhys(false);
    }
  };

  const confidencePercent = draft
    ? Math.round((draft.classification_confidence || 0) * 100)
    : 0;

  return (
    <Box sx={{ p: 3 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={1}
        sx={{ mb: 1 }}
      >
        <Typography variant="h5" fontWeight={700}>
          CAPA & Nonconformity AI Assistant
        </Typography>
        {(draft || incidentDescription || fiveWhysChain.length > 0) && (
          <Button
            variant="outlined"
            size="small"
            onClick={handleClearActiveForm}
          >
            New Incident
          </Button>
        )}
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Classify ISO/IEC 17025 nonconformities, review AI-suggested severity,
        edit 5-Whys root cause drafts, and inspect similar historical cases.
      </Typography>

      {/* Step 1: Nonconformity Incident Input */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            1. Nonconformity Incident Details
          </Typography>
          <Box component="form" onSubmit={handleAnalyzeIncident}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  label="Incident / Nonconformity Description"
                  placeholder="e.g., Analytical balance calibration expired 4 days ago during water sample testing..."
                  value={incidentDescription}
                  onChange={(e) => setIncidentDescription(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Lab Section (Optional)"
                  placeholder="e.g., Chemistry, Microbiology, HPLC"
                  value={labSection}
                  onChange={(e) => setLabSection(e.target.value)}
                  sx={{ mb: 2 }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  disabled={loadingClassify}
                >
                  {loadingClassify ? (
                    <CircularProgress size={22} color="inherit" />
                  ) : (
                    "Classify & Retrieve Cases"
                  )}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Left Column: S1-19 Classification Results + S1-28 5-Whys Editor */}
        <Grid item xs={12} lg={7}>
          {/* S1-19: Classification Results & User Override Interface */}
          {draft && (
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="subtitle1" fontWeight={600}>
                    2. Classification & Severity Assessment
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip
                      label="AI-Suggested"
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                    <Chip
                      label={editedSeverity || draft.predicted_severity}
                      size="small"
                      color={getSeverityColor(
                        editedSeverity || draft.predicted_severity
                      )}
                    />
                  </Stack>
                </Stack>

                {/* Confidence Bar & ISO Clause */}
                <Box sx={{ mb: 2 }}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    sx={{ mb: 0.5 }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      AI Confidence Score: <strong>{confidencePercent}%</strong>
                    </Typography>
                    {draft.iso17025_clause && (
                      <Typography variant="caption" color="text.secondary">
                        ISO/IEC 17025 Clause:{" "}
                        <strong>{draft.iso17025_clause}</strong> (
                        {draft.clause_title})
                      </Typography>
                    )}
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={confidencePercent}
                    sx={{ height: 6, borderRadius: 3 }}
                  />
                </Box>

                {draft.classification_explanation && (
                  <Alert severity="info" sx={{ mb: 2.5 }}>
                    {draft.classification_explanation}
                  </Alert>
                )}

                {/* Editable Category & Severity Controls (Quality Manager Override) */}
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>
                        Nonconformity Category (Editable)
                      </InputLabel>
                      <Select
                        value={editedCategory}
                        label="Nonconformity Category (Editable)"
                        onChange={(e) => setEditedCategory(e.target.value)}
                      >
                        {CATEGORY_OPTIONS.map((opt) => (
                          <MenuItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Severity Level (Editable)</InputLabel>
                      <Select
                        value={editedSeverity}
                        label="Severity Level (Editable)"
                        onChange={(e) => setEditedSeverity(e.target.value)}
                      >
                        {SEVERITY_OPTIONS.map((sev) => (
                          <MenuItem key={sev} value={sev}>
                            {sev}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Quality Manager Review Notes"
                      value={reviewerNotes}
                      onChange={(e) => setReviewerNotes(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    onClick={handleSaveClassificationEdits}
                    disabled={savingClassification}
                  >
                    {savingClassification
                      ? "Saving..."
                      : "Save Classification Edits"}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={handleGenerateFiveWhys}
                    disabled={loadingWhys}
                  >
                    {loadingWhys
                      ? "Generating 5-Whys..."
                      : "Generate 5-Whys AI Draft"}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}

          {/* S1-28: React UI for Editing AI-Generated 5 Whys Drafts */}
          {fiveWhysChain.length > 0 && (
            <Card variant="outlined">
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Typography variant="subtitle1" fontWeight={600}>
                    3. Root Cause Analysis (5-Whys Chain)
                  </Typography>
                  <Chip
                    label="AI-Generated Draft"
                    size="small"
                    color="secondary"
                    variant="filled"
                  />
                </Stack>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 2 }}
                >
                  Review and edit each sequential causal step below before
                  finalizing the CAPA root cause.
                </Typography>

                <Stack spacing={2} sx={{ mb: 2.5 }}>
                  {fiveWhysChain.map((item, idx) => (
                    <Paper
                      key={item.step || idx}
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        bgcolor: item.is_edited_by_user ? "#f8fafc" : "inherit",
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1 }}
                      >
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          color="primary"
                        >
                          WHY #{item.step || idx + 1}: {item.why_question}
                        </Typography>
                        <Chip
                          size="small"
                          label={
                            item.is_edited_by_user
                              ? "Edited by User"
                              : "AI Draft"
                          }
                          color={item.is_edited_by_user ? "success" : "default"}
                          variant="outlined"
                        />
                      </Stack>
                      <TextField
                        fullWidth
                        size="small"
                        multiline
                        minRows={2}
                        value={item.cause || ""}
                        onChange={(e) =>
                          handleWhyStepChange(idx, e.target.value)
                        }
                      />
                    </Paper>
                  ))}
                </Stack>

                <Button
                  variant="contained"
                  color="success"
                  onClick={handleSaveFiveWhys}
                  disabled={savingWhys}
                >
                  {savingWhys ? "Saving Chain..." : "Save 5-Whys Root Cause"}
                </Button>
              </CardContent>
            </Card>
          )}
        </Grid>

        {/* Right Column: S1-26 & S1-27 Similar Historical Cases & No-Match Handling */}
        <Grid item xs={12} lg={5}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                Similar Historical Nonconformities
              </Typography>
              <Divider sx={{ mb: 2 }} />

              {loadingSimilar && (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress size={28} />
                </Box>
              )}

              {!loadingSimilar && !similarResult && (
                <Typography variant="body2" color="text.secondary">
                  Submit an incident description to search authorized historical
                  nonconformity records.
                </Typography>
              )}

              {/* S1-27: Explicit No-Match & Restricted Cases Handling */}
              {!loadingSimilar &&
                similarResult &&
                !similarResult.match_found && (
                  <Alert severity="warning">
                    {similarResult.message ||
                      "No matching historical cases found."}
                  </Alert>
                )}

              {!loadingSimilar &&
                similarResult &&
                similarResult.restricted_filtered_count > 0 && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    {similarResult.restricted_filtered_count} confidential case(s)
                    hidden based on your role permissions.
                  </Alert>
                )}

              {/* S1-26: Retrieved Similar Cases with Source Records */}
              {!loadingSimilar && similarResult?.match_found && (
                <Stack spacing={2}>
                  {similarResult.similar_cases.map((item) => (
                    <Paper key={item.nc_id} variant="outlined" sx={{ p: 2 }}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1 }}
                      >
                        <Typography variant="subtitle2" fontWeight={700}>
                          {item.nc_id}
                        </Typography>
                        <Stack direction="row" spacing={0.5}>
                          <Chip
                            size="small"
                            label={`${item.similarity_percentage}% Match`}
                            color="primary"
                            variant="outlined"
                          />
                          <Chip
                            size="small"
                            label={item.severity}
                            color={getSeverityColor(item.severity)}
                          />
                        </Stack>
                      </Stack>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mb: 1 }}
                      >
                        Category: <strong>{item.root_cause_category}</strong> |
                        Clause: <strong>{item.iso17025_clause || "N/A"}</strong>{" "}
                        | Section: {item.lab_section}
                      </Typography>

                      <Typography variant="body2" sx={{ mb: 1 }}>
                        {item.description}
                      </Typography>

                      {item.corrective_action && (
                        <Box
                          sx={{ bgcolor: "#f1f5f9", p: 1, borderRadius: 1 }}
                        >
                          <Typography
                            variant="caption"
                            fontWeight={600}
                            display="block"
                          >
                            Past Corrective Action:
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {item.corrective_action}
                          </Typography>
                        </Box>
                      )}
                    </Paper>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Bottom Log Table (Similar to Recent Uploaded Certificates Log) */}
      <Card variant="outlined">
        <CardContent>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 2 }}
          >
            <Typography variant="subtitle1" fontWeight={600}>
              Recent CAPA &amp; Nonconformity Log
            </Typography>
            {caseLog.length > 0 && (
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setCaseLog([]);
                  localStorage.removeItem(LOG_STORAGE_KEY);
                }}
              >
                Clear Log
              </Button>
            )}
          </Stack>

          {caseLog.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No nonconformity cases logged yet.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Incident</TableCell>
                    <TableCell>Lab Section</TableCell>
                    <TableCell>Category / Severity</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Confidence</TableCell>
                    <TableCell>Logged</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {caseLog.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell sx={{ maxWidth: 260 }}>
                        <Typography variant="body2" fontWeight={600} noWrap>
                          {row.incidentDescription}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {String(row.id).slice(0, 8)}...
                        </Typography>
                      </TableCell>
                      <TableCell>{row.labSection}</TableCell>
                      <TableCell>
                        {row.editedCategory || "—"} ·{" "}
                        <strong>{row.editedSeverity || "—"}</strong>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={row.statusLabel}
                          color={
                            row.statusLabel === "Root Cause Saved"
                              ? "success"
                              : row.statusLabel === "Reviewed"
                                ? "info"
                                : "warning"
                          }
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{row.confidence}%</TableCell>
                      <TableCell>{row.loggedDate}</TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleLoadLogEntry(row)}
                        >
                          Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}