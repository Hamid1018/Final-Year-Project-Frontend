import apiClient from "./apiClient";

/**
 * Resolves the endpoint cleanly whether VITE_BASE_URL ends with '/api' or not
 */
function getCertificatesEndpoint() {
  const base = (apiClient.getBaseURL() || "").replace(/\/+$/, "");
  return base.endsWith("/api")
    ? "/ai/ocr/certificates/"
    : "/api/ai/ocr/certificates/";
}

/**
 * Extract a readable error message from an apisauce response
 */
function extractApiError(response, fallbackMessage) {
  const data = response?.data;
  if (!data) return response?.problem || fallbackMessage;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (Array.isArray(data.file) && data.file[0]) return data.file[0];
  if (Array.isArray(data.document_type) && data.document_type[0]) {
    return data.document_type[0];
  }
  return fallbackMessage;
}

/**
 * Fetch all uploaded calibration & supplier certificates (GET /api/ai/ocr/certificates/)
 */
export async function fetchCertificateDocuments() {
  const response = await apiClient.get(getCertificatesEndpoint());
  if (!response.ok) {
    throw new Error(
      extractApiError(response, "Failed to load uploaded certificates.")
    );
  }
  return response.data;
}

/**
 * Upload a certificate file with progress tracking (POST /api/ai/ocr/certificates/)
 */
export async function uploadCertificateDocument(
  { file, documentType, instrumentId, inspectionId },
  onProgress
) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("document_type", documentType);

  if (instrumentId) {
    formData.append("instrument", String(instrumentId).trim());
  }
  if (inspectionId) {
    formData.append("inspection", String(inspectionId).trim());
  }

  const response = await apiClient.post(getCertificatesEndpoint(), formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && typeof onProgress === "function") {
        const percent = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percent);
      }
    },
  });

  if (!response.ok) {
    throw new Error(
      extractApiError(
        response,
        `Upload failed with status ${response.status || "error"}.`
      )
    );
  }

  return response.data;
}