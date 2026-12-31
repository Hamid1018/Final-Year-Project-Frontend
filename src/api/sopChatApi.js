import apiClient from "./apiClient";

/**
 * Resolves /ai/sop/... cleanly whether VITE_BASE_URL ends with '/api' or not.
 */
function getSopEndpoint(subPath) {
  const base = (apiClient.getBaseURL() || "").replace(/\/+$/, "");
  const prefix = base.endsWith("/api") ? "/ai/sop" : "/api/ai/sop";
  const normalized = subPath.startsWith("/") ? subPath : `/${subPath}`;
  return `${prefix}${normalized}`;
}

function extractApiError(response, fallbackMessage) {
  if (response?.problem === "NETWORK_ERROR") {
    return "Cannot reach the backend server. Please verify the API is running.";
  }
  const data = response?.data;
  if (!data) return response?.problem || fallbackMessage;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (Array.isArray(data.question) && data.question[0]) return data.question[0];
  if (Array.isArray(data.session_id) && data.session_id[0]) return data.session_id[0];
  return fallbackMessage;
}

export async function askSopQuestion({ question, sessionId = null, topK = 4 }) {
  const payload = { question, top_k: topK };
  if (sessionId) payload.session_id = sessionId;

  const response = await apiClient.post(getSopEndpoint("/chat/"), payload);
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to get an answer from SOP Assistant."));
  }
  return response.data;
}

export async function fetchSopSessions() {
  const response = await apiClient.get(getSopEndpoint("/sessions/"));
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to load chat history."));
  }
  return Array.isArray(response.data) ? response.data : [];
}

export async function fetchSopSessionDetail(sessionId) {
  const response = await apiClient.get(getSopEndpoint(`/sessions/${sessionId}/`));
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to load conversation."));
  }
  return response.data;
}

export async function deleteSopSession(sessionId) {
  const response = await apiClient.delete(getSopEndpoint(`/sessions/${sessionId}/`));
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to delete conversation."));
  }
  return true;
}

export async function fetchIndexedSopDocuments() {
  const response = await apiClient.get(getSopEndpoint("/documents/"));
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to load indexed SOP documents."));
  }
  return Array.isArray(response.data) ? response.data : [];
}

export async function fetchSopDocumentDetail(documentId) {
  const response = await apiClient.get(getSopEndpoint(`/documents/${documentId}/`));
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to load SOP document details."));
  }
  return response.data;
}

export async function fetchSopIndexStatus() {
  const response = await apiClient.get(getSopEndpoint("/index/status/"));
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to load vector index status."));
  }
  return response.data;
}

export async function triggerSopReindex({ force = true, documentCode = "" } = {}) {
  const response = await apiClient.post(getSopEndpoint("/index/reindex/"), {
    force,
    document_code: documentCode,
  });
  if (!response.ok) {
    throw new Error(extractApiError(response, "Failed to reindex SOP documents."));
  }
  return response.data;
}
