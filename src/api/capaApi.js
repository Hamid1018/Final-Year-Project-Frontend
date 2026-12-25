import apiClient from "./apiClient";

const capaApi = {
  // Classify nonconformity & create draft
  classifyNonconformity: (payload) =>
    apiClient.post("/ai/capa/classify/", payload),

  //  Get or update classification overrides (final_category, final_severity, reviewer_notes)
  getCapaDraft: (analysisId) =>
    apiClient.get(`/ai/capa/drafts/${analysisId}/`),

  updateCapaClassification: (analysisId, payload) =>
    apiClient.patch(`/ai/capa/drafts/${analysisId}/`, payload),

  //  Generate & inline-edit 5 Whys AI draft
  generateFiveWhys: (analysisId) =>
    apiClient.post(`/ai/capa/drafts/${analysisId}/five-whys/generate/`),

  updateFiveWhysChain: (analysisId, fiveWhysChain) =>
    apiClient.patch(`/ai/capa/drafts/${analysisId}/five-whys/generate/`, {
      five_whys_chain: fiveWhysChain,
    }),

  // Retrieve similar past nonconformities
  retrieveSimilarCases: (payload) =>
    apiClient.post("/ai/capa/similar-cases/", payload),

  // Approve CAPA draft (Quality Manager)
  approveCapaDraft: (analysisId, reviewerNotes = "") =>
    apiClient.post(`/ai/capa/drafts/${analysisId}/approve/`, {
      reviewer_notes: reviewerNotes,
    }),
};

export default capaApi;
