import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCertificateDocuments,
  uploadCertificateDocument,
} from "../api/certificateUploadApi";
import { store } from "../redux/store";
import CertificateReviewPanel from "./CertificateReviewPanel";
import "./CertificateUploadPage.css";

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL || (import.meta.env.VITE_BASE_URL || "").replace(/\/api\/?$/, "") || window.location.origin);

const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff"];
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/tiff",
  "",
]);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const PRIMARY_DOC_TYPES = [
  {
    value: "calibration_certificate",
    title: "Calibration Certificate",
    subtitle:
      "ISO/IEC 17025 Clause 6.4 external/internal equipment calibration certificates",
    badge: "Equipment & Metrology",
  },
  {
    value: "supplier_certificate_of_analysis",
    title: "Supplier Certificate of Analysis (CoA)",
    subtitle:
      "ISO/IEC 17025 Clause 6.6 reagent, reference standard, and batch CoAs",
    badge: "Incoming Materials",
  },
];

const SECONDARY_DOC_TYPES = [
  { value: "test_request_form", label: "Test Request Form (TRF)" },
  { value: "instrument_printout", label: "Instrument Printout / Raw Slip" },
  { value: "chain_of_custody", label: "Chain of Custody (CoC)" },
];

const STATUS_LABELS = {
  uploaded: { label: "Uploaded", tone: "neutral" },
  processing: { label: "Processing OCR", tone: "info" },
  ready_for_review: { label: "Ready for Review", tone: "warning" },
  reviewed: { label: "Reviewed", tone: "info" },
  approved: { label: "Approved & Committed", tone: "success" },
  failed: { label: "OCR Failed", tone: "danger" },
};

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

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

async function computeFileSha256(file) {
  if (!file || !window.crypto?.subtle) return "";
  const buffer = await file.arrayBuffer();
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function CertificateUploadPage() {
  const fileInputRef = useRef(null);
  const reviewPanelRef = useRef(null);

  const [documentType, setDocumentType] = useState("calibration_certificate");
  const [instrumentId, setInstrumentId] = useState("");
  const [inspectionId, setInspectionId] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [clientSha256, setClientSha256] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [activeResult, setActiveResult] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function loadDocuments() {
    setLoadingList(true);
    try {
      const list = await fetchCertificateDocuments();
      setDocuments(Array.isArray(list) ? list : []);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoadingList(false);
    }
  }

  async function handleInspectCertificate(doc) {
    if (!doc?.id) return;
    setErrorMessage("");
    setActiveResult(doc);

    try {
      setTimeout(() => {
        reviewPanelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 80);
    } catch {
      // Ignore scroll errors
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/ai/ocr/certificates/${doc.id}/`,
        {
          headers: getAuthHeaders(),
        }
      );
      if (res.ok) {
        const freshDoc = await res.json();
        setActiveResult(freshDoc);
      }
    } catch {
      // Keep existing row object if detail fetch fails
    }
  }

  async function validateAndSelectFile(file) {
    setErrorMessage("");
    setSuccessMessage("");
    setClientSha256("");
    if (!file) return;

    const dotIndex = file.name.lastIndexOf(".");
    const ext = dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : "";

    if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
      setErrorMessage(
        `Unsupported file format '${ext || "none"}'. Allowed formats: ${ALLOWED_EXTENSIONS.join(", ")}.`
      );
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setErrorMessage(
        `Invalid file MIME type '${file.type}' for '${file.name}'.`
      );
      return;
    }

    if (file.size <= 0) {
      setErrorMessage(
        "Selected file is empty (0 bytes). Please choose a valid document."
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(
        `File size (${formatBytes(file.size)}) exceeds the ${formatBytes(MAX_FILE_SIZE_BYTES)} limit.`
      );
      return;
    }

    const digest = await computeFileSha256(file);
    setClientSha256(digest);

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);

    if (file.type.startsWith("image/") && ![".tif", ".tiff"].includes(ext)) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl("");
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndSelectFile(droppedFile);
  }

  function handleDropzoneKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  }

  function clearSelectedFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setClientSha256("");
    setPreviewUrl("");
    setErrorMessage("");
    setSuccessMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage(
        "Please select or drop a certificate file before uploading."
      );
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const createdDoc = await uploadCertificateDocument(
        {
          file: selectedFile,
          documentType,
          instrumentId:
            documentType === "calibration_certificate" ? instrumentId : "",
          inspectionId:
            documentType === "supplier_certificate_of_analysis"
              ? inspectionId
              : "",
          clientSha256,
        },
        (pct) => setUploadProgress(pct)
      );

      setActiveResult(createdDoc);
      setSuccessMessage(
        `Uploaded "${createdDoc.original_filename}" and extracted structured OCR fields.`
      );
      clearSelectedFile();
      setInstrumentId("");
      setInspectionId("");
      await loadDocuments();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setUploading(false);
    }
  }

  const draft = activeResult?.ocr_draft;
  const extractedEntries = useMemo(
    () =>
      draft?.extracted_fields
        ? Object.entries(draft.extracted_fields).filter(
            ([key]) => key !== "uncertainty"
          )
        : [],
    [draft?.extracted_fields]
  );

  return (
    <div className="cert-upload-page">
      <header className="cert-upload-header">
        <div>
          <span className="iso-pill">ISO/IEC 17025 Smart Document Import</span>
          <h1>Calibration &amp; Supplier Certificate Upload</h1>
          <p>
            Upload scanned certificates or digital PDFs to automatically extract
            traceability metadata, flag low-confidence fields, and stage drafts
            for QA review.
          </p>
        </div>
      </header>

      <div className="cert-upload-grid">
        {/* Left Column: Upload Form */}
        <section className="cert-card">
          <h2>1. Select Certificate Category &amp; File</h2>

          <form onSubmit={handleSubmit} noValidate>
            <div className="doc-type-cards">
              {PRIMARY_DOC_TYPES.map((item) => {
                const selected = documentType === item.value;
                return (
                  <button
                    type="button"
                    key={item.value}
                    className={`doc-type-card ${selected ? "selected" : ""}`}
                    onClick={() => setDocumentType(item.value)}
                  >
                    <span className="doc-type-badge">{item.badge}</span>
                    <strong>{item.title}</strong>
                    <small>{item.subtitle}</small>
                  </button>
                );
              })}
            </div>

            <div className="secondary-type-row">
              <label htmlFor="other-doc-type">
                Other Laboratory Document Type:
              </label>
              <select
                id="other-doc-type"
                value={
                  SECONDARY_DOC_TYPES.some((d) => d.value === documentType)
                    ? documentType
                    : ""
                }
                onChange={(e) => {
                  if (e.target.value) setDocumentType(e.target.value);
                }}
              >
                <option value="">
                  -- Select if not Calibration / Supplier CoA --
                </option>
                {SECONDARY_DOC_TYPES.map((doc) => (
                  <option key={doc.value} value={doc.value}>
                    {doc.label}
                  </option>
                ))}
              </select>
            </div>

            {documentType === "calibration_certificate" && (
              <div className="lims-link-field">
                <label htmlFor="instrument-id">
                  Target piLIMS Instrument ID <span>(Optional)</span>
                </label>
                <input
                  id="instrument-id"
                  type="number"
                  min="1"
                  placeholder="e.g., 12 (links certificate directly to Instrument record)"
                  value={instrumentId}
                  onChange={(e) => setInstrumentId(e.target.value)}
                />
              </div>
            )}

            {documentType === "supplier_certificate_of_analysis" && (
              <div className="lims-link-field">
                <label htmlFor="inspection-id">
                  Target Incoming Material Inspection ID <span>(Optional)</span>
                </label>
                <input
                  id="inspection-id"
                  type="number"
                  min="1"
                  placeholder="e.g., 45 (links CoA directly to Incoming Inspection record)"
                  value={inspectionId}
                  onChange={(e) => setInspectionId(e.target.value)}
                />
              </div>
            )}

            <div
              role="button"
              tabIndex={0}
              aria-label="Upload certificate file by clicking or dragging and dropping"
              className={`dropzone ${isDragging ? "dragging" : ""} ${
                selectedFile ? "has-file" : ""
              }`}
              onKeyDown={handleDropzoneKeyDown}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                hidden
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
              />

              {!selectedFile ? (
                <div className="dropzone-placeholder">
                  <div className="upload-icon">&#8682;</div>
                  <p>
                    <strong>Click to browse</strong> or drag &amp; drop
                    certificate here
                  </p>
                  <span>
                    Supported: PDF, PNG, JPG, JPEG, TIF, TIFF (Max 15 MB)
                  </span>
                </div>
              ) : (
                <div
                  className="selected-file-box"
                  onClick={(e) => e.stopPropagation()}
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Certificate preview"
                      className="file-thumb"
                    />
                  ) : (
                    <div className="pdf-thumb">
                      {selectedFile.name.split(".").pop().toUpperCase()}
                    </div>
                  )}
                  <div className="file-meta">
                    <strong>{selectedFile.name}</strong>
                    <span>{formatBytes(selectedFile.size)}</span>
                    {clientSha256 && (
                      <small
                        className="checksum-text"
                        title={clientSha256}
                      >
                        SHA-256: {clientSha256.slice(0, 16)}...
                      </small>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-remove-file"
                    onClick={clearSelectedFile}
                    disabled={uploading}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {uploading && (
              <div className="progress-wrapper">
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <small>
                  {uploadProgress < 100
                    ? `Uploading file (${uploadProgress}%)...`
                    : "Running OpenCV + PP-OCRv4 text extraction..."}
                </small>
              </div>
            )}

            {errorMessage && (
              <div className="alert alert-danger">{errorMessage}</div>
            )}
            {successMessage && (
              <div className="alert alert-success">{successMessage}</div>
            )}

            <button
              type="submit"
              className="btn-primary-upload"
              disabled={uploading || !selectedFile}
            >
              {uploading
                ? "Processing Document..."
                : "Upload & Run OCR Extraction"}
            </button>
          </form>
        </section>

        {/* Right Column: Live OCR Extraction Draft Result */}
        <section className="cert-card">
          <h2>2. Extracted OCR Draft Preview</h2>

          {!activeResult ? (
            <div className="empty-preview">
              <p>
                Upload a certificate on the left or click any row in the{" "}
                <strong>Recent Uploads</strong> table below to inspect extracted
                fields, confidence scores, and ISO/IEC 17025 validation alerts.
              </p>
            </div>
          ) : (
            <div className="ocr-result-panel">
              <div className="result-meta-bar">
                <div>
                  <strong>{activeResult.original_filename}</strong>
                  <small
                    className="checksum-text"
                    title={activeResult.sha256_checksum}
                  >
                    SHA-256: {activeResult.sha256_checksum || "—€”"}
                  </small>
                </div>
                <span className="confidence-pill">
                  Overall Confidence:{" "}
                  {Math.round((draft?.overall_confidence || 0) * 100)}%
                </span>
              </div>

              {draft?.validation_warnings?.length > 0 && (
                <div className="warnings-box">
                  <strong>ISO/IEC 17025 Validation Alerts:</strong>
                  <ul>
                    {draft.validation_warnings.map((w, idx) => (
                      <li key={idx}>
                        <code>{w.code}</code>: {w.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <table className="fields-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Extracted Value</th>
                    <th>Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {extractedEntries.map(([key, val]) => {
                    const conf = draft?.field_confidences?.[key] ?? 0;
                    const isLow = conf < 0.8;
                    return (
                      <tr key={key} className={isLow ? "low-conf-row" : ""}>
                        <td className="field-key">{key.replace(/_/g, " ")}</td>
                        <td>
                          {val ? (
                            <strong>{String(val)}</strong>
                          ) : (
                            <em className="missing-val">Not detected</em>
                          )}
                        </td>
                        <td>
                          <span
                            className={`conf-badge ${
                              isLow ? "conf-low" : "conf-ok"
                            }`}
                          >
                            {Math.round(conf * 100)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Side-by-Side Document Review & Field Editing Panel */}
      {activeResult && (
        <div ref={reviewPanelRef}>
          <CertificateReviewPanel
            documentItem={activeResult}
            onDocumentUpdated={(updatedDoc) => {
              setActiveResult(updatedDoc);
              setDocuments((prev) =>
                prev.map((item) => (item.id === updatedDoc.id ? updatedDoc : item))
              );
            }}
            onClose={() => setActiveResult(null)}
          />
        </div>
      )}

      {/* Bottom Section: Recent Uploaded Certificates */}
      <section className="cert-card history-section">
        <div className="history-header">
          <h2>Recent Uploaded Certificates</h2>
          <button
            type="button"
            className="btn-refresh"
            onClick={loadDocuments}
            disabled={loadingList}
          >
            {loadingList ? "Refreshing..." : "Refresh List"}
          </button>
        </div>

        {documents.length === 0 && !loadingList ? (
          <p className="muted-text">No certificates uploaded yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="history-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Document Type</th>
                  <th>Status</th>
                  <th>OCR Confidence</th>
                  <th>Uploaded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => {
                  const st = STATUS_LABELS[doc.status] || {
                    label: doc.status,
                    tone: "neutral",
                  };
                  return (
                    <tr key={doc.id}>
                      <td>
                        <strong>{doc.original_filename}</strong>
                        <div className="sub-id">
                          {String(doc.id || "").slice(0, 8)}...
                        </div>
                      </td>
                      <td>{String(doc.document_type || "").replace(/_/g, " ")}</td>
                      <td>
                        <span className={`status-pill tone-${st.tone}`}>
                          {st.label}
                        </span>
                      </td>
                      <td>
                        {doc.ocr_draft
                          ? `${Math.round((doc.ocr_draft.overall_confidence || 0) * 100)}%`
                          : "—€”"}
                      </td>
                      <td>{doc.created_at}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-inspect"
                          onClick={() => handleInspectCertificate(doc)}
                        >
                          Inspect OCR
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}


