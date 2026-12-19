
import React, { useEffect, useRef, useState } from "react";
import {
  fetchCertificateDocuments,
  uploadCertificateDocument,
} from "../api/certificateUploadApi";
import "./CertificateUploadPage.css";

const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".tiff"];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const PRIMARY_DOC_TYPES = [
  {
    value: "calibration_certificate",
    title: "Calibration Certificate",
    subtitle: "ISO/IEC 17025 Clause 6.4 external/internal equipment calibration certificates",
    badge: "Equipment & Metrology",
  },
  {
    value: "supplier_certificate_of_analysis",
    title: "Supplier Certificate of Analysis (CoA)",
    subtitle: "ISO/IEC 17025 Clause 6.6 reagent, reference standard, and batch CoAs",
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

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export default function CertificateUploadPage() {
  const fileInputRef = useRef(null);

  const [documentType, setDocumentType] = useState("calibration_certificate");
  const [instrumentId, setInstrumentId] = useState("");
  const [inspectionId, setInspectionId] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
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

  function validateAndSelectFile(file) {
    setErrorMessage("");
    setSuccessMessage("");
    if (!file) return;

    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setErrorMessage(
        `Unsupported file format '${ext}'. Allowed formats: ${ALLOWED_EXTENSIONS.join(", ")}.`
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(
        `File size (${formatBytes(file.size)}) exceeds the 15 MB limit.`
      );
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);

    if (file.type.startsWith("image/") && ext !== ".tiff") {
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

  function clearSelectedFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage("Please select or drop a certificate file before uploading.");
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
  const extractedEntries = draft?.extracted_fields
    ? Object.entries(draft.extracted_fields)
    : [];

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

          <form onSubmit={handleSubmit}>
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
              <label htmlFor="other-doc-type">Other Laboratory Document Type:</label>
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
                <option value="">-- Select if not Calibration / Supplier CoA --</option>
                {SECONDARY_DOC_TYPES.map((doc) => (
                  <option key={doc.value} value={doc.value}>
                    {doc.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Contextual LIMS Record Link */}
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

            {/* Drag-and-Drop Zone */}
            <div
              className={`dropzone ${isDragging ? "dragging" : ""} ${
                selectedFile ? "has-file" : ""
              }`}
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
                accept=".pdf,.png,.jpg,.jpeg,.tiff"
                hidden
                onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
              />

              {!selectedFile ? (
                <div className="dropzone-placeholder">
                  <div className="upload-icon">&#8682;</div>
                  <p>
                    <strong>Click to browse</strong> or drag &amp; drop certificate here
                  </p>
                  <span>Supported: PDF, PNG, JPG, JPEG, TIFF (Max 15 MB)</span>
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

            {errorMessage && <div className="alert alert-danger">{errorMessage}</div>}
            {successMessage && (
              <div className="alert alert-success">{successMessage}</div>
            )}

            <button
              type="submit"
              className="btn-primary-upload"
              disabled={uploading || !selectedFile}
            >
              {uploading ? "Processing Document..." : "Upload & Run OCR Extraction"}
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
                  <small className="checksum-text">
                    SHA-256: {activeResult.sha256_checksum?.slice(0, 16)}...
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
                        <div className="sub-id">{doc.id.slice(0, 8)}...</div>
                      </td>
                      <td>{doc.document_type.replace(/_/g, " ")}</td>
                      <td>
                        <span className={`status-pill tone-${st.tone}`}>
                          {st.label}
                        </span>
                      </td>
                      <td>
                        {doc.ocr_draft
                          ? `${Math.round(doc.ocr_draft.overall_confidence * 100)}%`
                          : "—"}
                      </td>
                      <td>{doc.created_at}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-inspect"
                          onClick={() => setActiveResult(doc)}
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