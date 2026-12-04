import apiClient from "./apiClient";

const capaApi = {
  // A4-01: Classify nonconformity & create draft
  classifyNonconformity: (payload) =>
    apiClient.post("/ai/capa/classify/", payload),

  // A4-01 (S1-19): Get or update classification overrides (final_category, final_severity, reviewer_notes)
  getCapaDraft: (analysisId) =>
    apiClient.get(`/ai/capa/drafts/${analysisId}/`),

  updateCapaClassification: (analysisId, payload) =>
    apiClient.patch(`/ai/capa/drafts/${analysisId}/`, payload),

  // A4-02 (S1-28): Generate & inline-edit 5 Whys AI draft
  generateFiveWhys: (analysisId) =>
    apiClient.post(`/ai/capa/drafts/${analysisId}/five-whys/generate/`),

  updateFiveWhysChain: (analysisId, fiveWhysChain) =>
    apiClient.patch(`/ai/capa/drafts/${analysisId}/five-whys/generate/`, {
      five_whys_chain: fiveWhysChain,
    }),

  // A4-04 (S1-25, S1-26, S1-27): Retrieve similar past nonconformities
  retrieveSimilarCases: (payload) =>
    apiClient.post("/ai/capa/similar-cases/", payload),

  // Approve CAPA draft (Quality Manager)
  approveCapaDraft: (analysisId, reviewerNotes = "") =>
    apiClient.post(`/ai/capa/drafts/${analysisId}/approve/`, {
      reviewer_notes: reviewerNotes,
    }),
};

export default capaApi;