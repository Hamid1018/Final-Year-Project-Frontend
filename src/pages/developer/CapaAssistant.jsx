import React, { useState } from "react";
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
  TextField,
  Typography,
} from "@mui/material";
import { toast } from "react-toastify";
import capaApi from "../../api/capaApi";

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

export default function CapaAssistant() {
  // Incident Input State
  const [incidentDescription, setIncidentDescription] = useState("");
  const [labSection, setLabSection] = useState("");
  const [loadingClassify, setLoadingClassify] = useState(false);

  // S1-19: Classification & User Editing State
  const [draft, setDraft] = useState(null);
  const [editedCategory, setEditedCategory] = useState("");
  const [editedSeverity, setEditedSeverity] = useState("");
  const [reviewerNotes, setReviewerNotes] = useState("");
  const [savingClassification, setSavingClassification] = useState(false);

  // S1-28: 5-Whys AI Draft & Inline Editor State
  const [fiveWhysChain, setFiveWhysChain] = useState([]);
  const [loadingWhys, setLoadingWhys] = useState(false);
  const [savingWhys, setSavingWhys] = useState(false);

  // S1-26 & S1-27: Similar Cases & No-Match / Permission State
  const [similarResult, setSimilarResult] = useState(null);
  const [loadingSimilar, setLoadingSimilar] = useState(false);

  // Run AI Classification + Similar Case Retrieval together
  const handleAnalyzeIncident = async (e) => {
    e.preventDefault();
    if (!incidentDescription.trim()) {
      toast.warning("Please enter a nonconformity incident description.");
      return;
    }

    setLoadingClassify(true);
    setLoadingSimilar(true);
    setFiveWhysChain([]);

    try {
      const [classifyRes, similarRes] = await Promise.all([
        capaApi.classifyNonconformity({
          incident_description: incidentDescription.trim(),
          lab_section: labSection.trim(),
        }),
        capaApi.retrieveSimilarCases({
          incident_description: incidentDescription.trim(),
          lab_section: labSection.trim(),
          top_k: 4,
        }),
      ]);

      if (classifyRes.ok && classifyRes.data) {
        const data = classifyRes.data;
        setDraft(data);
        setEditedCategory(data.final_category || data.predicted_category || "Method");
        setEditedSeverity(data.final_severity || data.predicted_severity || "Major");
        setReviewerNotes(data.reviewer_notes || "");
        toast.success("AI classification completed.");
      } else {
        toast.error(classifyRes.data?.detail || "Failed to classify nonconformity.");
      }

      if (similarRes.ok && similarRes.data) {
        setSimilarResult(similarRes.data);
      } else {
        setSimilarResult({
          match_found: false,
          message: similarRes.data?.detail || "Unable to retrieve similar cases.",
          similar_cases: [],
        });
      }
    } catch (err) {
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
        setFiveWhysChain(res.data.five_whys_chain || []);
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
        setFiveWhysChain(res.data.five_whys_chain || fiveWhysChain);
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
      <Typography variant="h5" fontWeight={700} gutterBottom>
        CAPA & Nonconformity AI Assistant
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Classify ISO/IEC 17025 nonconformities, review AI-suggested severity, edit 5-Whys root cause drafts, and inspect similar historical cases.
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

      <Grid container spacing={3}>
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
                      color={getSeverityColor(editedSeverity || draft.predicted_severity)}
                    />
                  </Stack>
                </Stack>

                {/* Confidence Bar & ISO Clause */}
                <Box sx={{ mb: 2 }}>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      AI Confidence Score: <strong>{confidencePercent}%</strong>
                    </Typography>
                    {draft.iso17025_clause && (
                      <Typography variant="caption" color="text.secondary">
                        ISO/IEC 17025 Clause: <strong>{draft.iso17025_clause}</strong> ({draft.clause_title})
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
                      <InputLabel>Nonconformity Category (Editable)</InputLabel>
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
                    {savingClassification ? "Saving..." : "Save Classification Edits"}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={handleGenerateFiveWhys}
                    disabled={loadingWhys}
                  >
                    {loadingWhys ? "Generating 5-Whys..." : "Generate 5-Whys AI Draft"}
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

                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Review and edit each sequential causal step below before finalizing the CAPA root cause.
                </Typography>

                <Stack spacing={2} sx={{ mb: 2.5 }}>
                  {fiveWhysChain.map((item, idx) => (
                    <Paper
                      key={item.step || idx}
                      variant="outlined"
                      sx={{ p: 1.5, bgcolor: item.is_edited_by_user ? "#f8fafc" : "inherit" }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        sx={{ mb: 1 }}
                      >
                        <Typography variant="caption" fontWeight={700} color="primary">
                          WHY #{item.step || idx + 1}: {item.why_question}
                        </Typography>
                        <Chip
                          size="small"
                          label={item.is_edited_by_user ? "Edited by User" : "AI Draft"}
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
                        onChange={(e) => handleWhyStepChange(idx, e.target.value)}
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
                  Submit an incident description to search authorized historical nonconformity records.
                </Typography>
              )}

              {/* S1-27: Explicit No-Match & Restricted Cases Handling */}
              {!loadingSimilar && similarResult && !similarResult.match_found && (
                <Alert severity="warning">
                  {similarResult.message || "No matching historical cases found."}
                </Alert>
              )}

              {!loadingSimilar &&
                similarResult &&
                similarResult.restricted_filtered_count > 0 && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    {similarResult.restricted_filtered_count} confidential case(s) hidden based on your role permissions.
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

                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                        Category: <strong>{item.root_cause_category}</strong> | Clause:{" "}
                        <strong>{item.iso17025_clause || "N/A"}</strong> | Section: {item.lab_section}
                      </Typography>

                      <Typography variant="body2" sx={{ mb: 1 }}>
                        {item.description}
                      </Typography>

                      {item.corrective_action && (
                        <Box sx={{ bgcolor: "#f1f5f9", p: 1, borderRadius: 1 }}>
                          <Typography variant="caption" fontWeight={600} display="block">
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
    </Box>
  );
}