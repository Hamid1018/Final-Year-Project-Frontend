import React, { useEffect, useMemo, useState } from "react";
import { store } from "../redux/store";
import { getCsrfHeaders } from "../utils/csrf";

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL || (import.meta.env.VITE_BASE_URL || "").replace(/\/api\/?$/, "") || window.location.origin);

function getSelectedRoleId() {
  try {
    const roleStr = localStorage.getItem("selectedRole");
    if (!roleStr) return null;
    const role = JSON.parse(roleStr);
    return role?.id || null;
  } catch {
    return null;
  }
}

function getAuthHeaders() {
  const token =
    store?.getState()?.auth?.token ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    "";

  const headers = {};
  if (token) {
    headers.Authorization = `Token ${token}`;
  }

  const roleId = getSelectedRoleId();
  if (roleId) {
    headers["x-role-id"] = roleId;
  }

  return headers;
}

export async function submitCertificateReview(documentId, payload) {
  const res = await fetch(
    `${API_BASE}/api/ai/ocr/certificates/${documentId}/review/`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
        ...getCsrfHeaders("PATCH"),
      },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Failed to save OCR review edits.");
  }
  return data;
}

export async function approveCertificateDocument(documentId, payload = {}) {
  const res = await fetch(
    `${API_BASE}/api/ai/ocr/certificates/${documentId}/approve/`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
        ...getCsrfHeaders("POST"),
      },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Failed to approve certificate.");
  }
  return data;
}

function formatTimestamp(value) {
  if (!value) return "—€”";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString();
}

export default function CertificateReviewPanel({
  documentItem,
  onDocumentUpdated,
  onClose,
}) {
  const draft = documentItem?.ocr_draft || {};
  const initialFields = useMemo(() => {
    const raw = draft.extracted_fields || {};
    return Object.fromEntries(
      Object.entries(raw).filter(([key]) => key !== "uncertainty")
    );
  }, [documentItem?.id, draft.updated_at]);

  const [editedValues, setEditedValues] = useState(initialFields);
  const [reviewerNotes, setReviewerNotes] = useState(draft.reviewer_notes || "");
  const [dismissedWarnings, setDismissedWarnings] = useState([]);
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    const raw = documentItem?.ocr_draft?.extracted_fields || {};
    const filtered = Object.fromEntries(
      Object.entries(raw).filter(([key]) => key !== "uncertainty")
    );
    setEditedValues(filtered);
    setReviewerNotes(documentItem?.ocr_draft?.reviewer_notes || "");
    setDismissedWarnings([]);
    setConfirmApproveOpen(false);
    setFeedback({ type: "", text: "" });
  }, [documentItem?.id, documentItem?.ocr_draft?.updated_at]);

  if (!documentItem) return null;

  const isLocked = documentItem.status === "approved";
  const confidences = draft.field_confidences || {};
  const flagsByField = {};
  for (const flag of draft.low_confidence_flags || []) {
    if (flag?.field && flag.field !== "uncertainty") {
      flagsByField[flag.field] = flag;
    }
  }

  const activeWarnings = (draft.validation_warnings || []).filter((w) => {
    const key = typeof w === "string" ? w : w.code || w.message;
    return !dismissedWarnings.includes(key);
  });

  const hasUnsavedFieldEdits = Object.entries(editedValues).some(
    ([key, val]) => String(val ?? "") !== String(initialFields[key] ?? "")
  );
  const hasUnsavedNotes =
    String(reviewerNotes || "") !== String(draft.reviewer_notes || "");
  const hasUnsavedChanges =
    !isLocked &&
    (hasUnsavedFieldEdits || hasUnsavedNotes || dismissedWarnings.length > 0);

  function handleFieldChange(fieldKey, newValue) {
    setEditedValues((prev) => ({
      ...prev,
      [fieldKey]: newValue,
    }));
  }

  function handleDismissWarning(warning) {
    const key =
      typeof warning === "string"
        ? warning
        : warning.code || warning.message || "";
    if (!key) return;
    setDismissedWarnings((prev) =>
      prev.includes(key) ? prev : [...prev, key]
    );
  }

  async function saveCurrentDraftEdits() {
    const changedPayload = {};
    for (const [key, val] of Object.entries(editedValues)) {
      if (String(val ?? "") !== String(initialFields[key] ?? "")) {
        changedPayload[key] = val;
      }
    }

    const updatedDoc = await submitCertificateReview(documentItem.id, {
      extracted_fields: changedPayload,
      reviewer_notes: reviewerNotes,
      dismissed_warnings: dismissedWarnings,
    });
    setDismissedWarnings([]);
    if (onDocumentUpdated) {
      onDocumentUpdated(updatedDoc);
    }
    return updatedDoc;
  }

  async function handleSaveReview(e) {
    e.preventDefault();
    if (isLocked) return;

    setSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      await saveCurrentDraftEdits();
      setFeedback({
        type: "success",
        text: "Draft edits and review notes saved successfully.",
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmApprove() {
    if (isLocked || approving) return;

    setApproving(true);
    setFeedback({ type: "", text: "" });

    try {
      if (hasUnsavedChanges) {
        await saveCurrentDraftEdits();
      }

      const approvedDoc = await approveCertificateDocument(documentItem.id, {
        reviewer_notes: reviewerNotes,
        extracted_fields: editedValues,
      });

      setConfirmApproveOpen(false);
      setFeedback({
        type: "success",
        text: "Certificate approved and committed to audit trail.",
      });

      if (onDocumentUpdated) {
        onDocumentUpdated(approvedDoc);
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setApproving(false);
    }
  }

  const fileUrl = documentItem.file_url || "";
  const isPdf =
    documentItem.file_extension === ".pdf" ||
    fileUrl.toLowerCase().endsWith(".pdf");
  const fieldKeys = Object.keys(editedValues);

  const auditEntries = Array.isArray(documentItem.audit_logs)
    ? documentItem.audit_logs
    : Array.isArray(draft.audit_logs)
      ? draft.audit_logs
      : [];

  const approvedBy =
    documentItem.approved_by_name ||
    documentItem.approved_by ||
    draft.reviewed_by_name ||
    draft.reviewed_by ||
    "—€”";
  const approvedAt =
    documentItem.approved_at || draft.reviewed_at || draft.updated_at || "";

  return (
    <section className="cert-card review-workspace">
      <div className="review-header">
        <div>
          <h3>Side-by-Side Document Review &amp; Field Editor</h3>
          <small>
            File: <strong>{documentItem.original_filename}</strong> —· Status:{" "}
            <strong>{documentItem.status}</strong> —· Overall Confidence:{" "}
            <strong>{Math.round((draft.overall_confidence || 0) * 100)}%</strong>
          </small>
        </div>
        {onClose && (
          <button type="button" className="btn-refresh" onClick={onClose}>
            Close Panel
          </button>
        )}
      </div>

      <div className="side-by-side-grid">
        <div className="original-doc-pane">
          <h4>Original Document</h4>
          {!fileUrl ? (
            <p className="muted-text">Document preview URL not available.</p>
          ) : isPdf ? (
            <iframe
              src={fileUrl}
              title="Original PDF Certificate"
              className="pdf-frame"
            />
          ) : (
            <div className="image-preview-box">
              <img
                src={fileUrl}
                alt={documentItem.original_filename}
                className="original-cert-image"
              />
            </div>
          )}
        </div>

        <form className="editable-fields-pane" onSubmit={handleSaveReview}>
          <h4>Extracted Fields ({fieldKeys.length})</h4>

          {activeWarnings.length > 0 && (
            <div className="warnings-box">
              <strong>Active Validation Warnings:</strong>
              <ul>
                {activeWarnings.map((w, idx) => {
                  const text =
                    typeof w === "string"
                      ? w
                      : `${w.code || "WARNING"}: ${w.message || ""}`;
                  return (
                    <li key={idx}>
                      <span>{text}</span>
                      {!isLocked && (
                        <button
                          type="button"
                          className="btn-dismiss-warn"
                          onClick={() => handleDismissWarning(w)}
                        >
                          Dismiss
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="editable-fields-list">
            {fieldKeys.map((key) => {
              const conf = confidences[key] ?? 0;
              const flag = flagsByField[key];
              const isEdited = (draft.edited_fields || []).includes(key);
              const needsAttention = Boolean(flag) || conf < 0.8;

              return (
                <div
                  key={key}
                  className={`field-edit-row ${
                    needsAttention ? "needs-attention" : ""
                  }`}
                >
                  <div className="field-edit-meta">
                    <label htmlFor={`edit-${key}`}>
                      {key.replace(/_/g, " ")}
                    </label>
                    <div className="field-badges">
                      <span
                        className={`conf-badge ${
                          conf < 0.8 ? "conf-low" : "conf-ok"
                        }`}
                      >
                        {Math.round(conf * 100)}%
                      </span>
                      {flag?.flag_type && (
                        <span className="flag-tag">{flag.flag_type}</span>
                      )}
                      {isEdited && <span className="edited-tag">Edited</span>}
                    </div>
                  </div>

                  <input
                    id={`edit-${key}`}
                    type="text"
                    value={editedValues[key] ?? ""}
                    disabled={isLocked || saving || approving}
                    placeholder={
                      flag?.flag_type === "missing"
                        ? "Not detected —€” enter value manually"
                        : "Enter or verify field value"
                    }
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                  />

                  {flag?.reason && (
                    <small className="field-flag-reason">{flag.reason}</small>
                  )}
                </div>
              );
            })}
          </div>

          <div className="reviewer-notes-box">
            <label htmlFor="reviewer-notes">Reviewer Notes</label>
            <textarea
              id="reviewer-notes"
              rows={2}
              value={reviewerNotes}
              disabled={isLocked || saving || approving}
              placeholder="Add verification remarks or reason for manual corrections..."
              onChange={(e) => setReviewerNotes(e.target.value)}
            />
          </div>

          {feedback.text && (
            <div
              className={`alert ${
                feedback.type === "error" ? "alert-danger" : "alert-success"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {!isLocked ? (
            <div className="review-actions-row">
              <button
                type="submit"
                className="btn-primary-upload"
                disabled={saving || approving}
              >
                {saving ? "Saving Draft Changes..." : "Save Draft Edits"}
              </button>

              <button
                type="button"
                className="btn-approve-cert"
                disabled={saving || approving}
                onClick={() => setConfirmApproveOpen((prev) => !prev)}
              >
                Approve &amp; Commit
              </button>
            </div>
          ) : (
            <div className="alert alert-success">
              This certificate is <strong>Approved</strong> and locked against
              further edits.
            </div>
          )}

          {confirmApproveOpen && !isLocked && (
            <div className="approve-confirm-box">
              <p>
                Confirm final approval for{" "}
                <strong>{documentItem.original_filename}</strong>?{" "}
                {hasUnsavedChanges
                  ? "Unsaved draft edits will be saved first, and the record will be locked."
                  : "Once approved, fields will be locked for ISO/IEC 17025 traceability."}
              </p>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="btn-approve-cert"
                  disabled={approving}
                  onClick={handleConfirmApprove}
                >
                  {approving ? "Approving..." : "Confirm Approval"}
                </button>
                <button
                  type="button"
                  className="btn-refresh"
                  disabled={approving}
                  onClick={() => setConfirmApproveOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Confirmation & Audit Trail Metadata */}
          <div className="audit-trail-box">
            <h4>Confirmation &amp; Audit Trail</h4>
            <div className="audit-summary-grid">
              <div>
                <small>Decision Status</small>
                <strong>{documentItem.status}</strong>
              </div>
              <div>
                <small>Reviewer / Actor</small>
                <strong>{String(approvedBy)}</strong>
              </div>
              <div>
                <small>Last Updated / Approved At</small>
                <strong>{formatTimestamp(approvedAt)}</strong>
              </div>
              <div>
                <small>Edited Fields Count</small>
                <strong>{(draft.edited_fields || []).length}</strong>
              </div>
            </div>

            {auditEntries.length > 0 && (
              <ul className="audit-log-list">
                {auditEntries.map((entry, idx) => (
                  <li key={entry.id || idx}>
                    <strong>{entry.action || entry.event || "Audit Event"}</strong>
                    {entry.actor ? ` by ${entry.actor}` : ""}
                    {entry.timestamp ? ` —· ${formatTimestamp(entry.timestamp)}` : ""}
                    {entry.details || entry.notes
                      ? ` —€” ${entry.details || entry.notes}`
                      : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}



