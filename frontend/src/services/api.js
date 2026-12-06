import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" }
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("campusiq-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function login(email, password) {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
}

export async function fetchColleges(params = {}) {
  const response = await api.get("/colleges", { params });
  return response.data;
}

export async function fetchCollege(id) {
  const response = await api.get(`/colleges/${id}`);
  return response.data;
}
export async function saveCollegeContacts(id, contacts) {
  return (await api.put(`/colleges/${id}/contacts`, { contacts })).data;
}

export async function createCollege(payload) {
  const response = await api.post("/colleges", payload);
  return response.data;
}
export async function updateCollege(id, payload) {
  return (await api.put(`/colleges/${id}`, payload)).data;
}

export async function createPlacementMetric(collegeId, payload) {
  const response = await api.post(`/colleges/${collegeId}/placement-metrics`, payload);
  return response.data;
}

export async function analyzeCollege(collegeId) {
  const response = await api.post(`/colleges/${collegeId}/analyses`, {});
  return response.data;
}

export async function fetchAnalyses(collegeId) {
  const response = await api.get(`/colleges/${collegeId}/analyses`);
  return response.data;
}

export async function calculateScore(collegeId) {
  const response = await api.post(`/colleges/${collegeId}/scores`, {});
  return response.data;
}
export async function fetchScoringSettings() {
  return (await api.get("/settings/scoring")).data;
}
export async function saveScoringSettings(weights) {
  return (await api.put("/settings/scoring", { weights })).data;
}

export async function fetchScores(collegeId) {
  const response = await api.get(`/colleges/${collegeId}/scores`);
  return response.data;
}

export async function generateProposal(collegeId) {
  const response = await api.post(`/colleges/${collegeId}/proposals/generate`, {});
  return response.data;
}

export async function fetchProposals(collegeId) {
  const response = await api.get(`/colleges/${collegeId}/proposals`);
  return response.data;
}

export async function updateProposal(proposalId, payload) {
  const response = await api.put(`/proposals/${proposalId}`, payload);
  return response.data;
}

export async function fetchOutreach(collegeId) {
  const response = await api.get(`/colleges/${collegeId}/outreach`);
  return response.data;
}

export async function generateEmailDraft(collegeId) {
  const response = await api.post(`/colleges/${collegeId}/outreach/email-draft`, {});
  return response.data;
}

export async function updateOutreach(messageId, payload) {
  const response = await api.put(`/outreach/${messageId}`, payload);
  return response.data;
}

export async function approveOutreach(messageId) {
  const response = await api.post(`/outreach/${messageId}/approve`, {});
  return response.data;
}

export async function sendOutreach(messageId) {
  const response = await api.post(`/outreach/${messageId}/send`, {});
  return response.data;
}

export async function fetchPartnership(collegeId) {
  const response = await api.get(`/colleges/${collegeId}/partnership`);
  return response.data;
}

export async function savePartnership(collegeId, payload) {
  const response = await api.put(`/colleges/${collegeId}/partnership`, payload);
  return response.data;
}
export async function addPartnershipActivity(collegeId, payload) {
  return (await api.post(`/colleges/${collegeId}/partnership/activities`, payload)).data;
}

export async function rejectOutreach(messageId) {
  return (await api.post(`/outreach/${messageId}/reject`, {})).data;
}

// The PDF route needs the sign-in token, so fetch the file instead of opening its URL.
export async function downloadProposalPdf(proposal) {
  const response = await api.get(`/proposals/${proposal._id}/pdf`, { responseType: "blob" });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${proposal.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function fetchSummary() {
  return (await api.get("/dashboard/summary")).data;
}
export async function fetchPartnerships() {
  return (await api.get("/partnerships")).data;
}
export async function startAgentRun(request, reuse) {
  return (await api.post("/agent/runs", { request, reuse })).data;
}
export async function fetchAgentRun(id) {
  return (await api.get(`/agent/runs/${id}`)).data;
}
export async function fetchAgentRuns() {
  return (await api.get("/agent/runs")).data;
}

export function errorText(error, fallback) {
  const data = error.response?.data;
  const details = Array.isArray(data?.details) ? data.details.join(", ") : typeof data?.details === "string" ? data.details : "";
  return [data?.error, details].filter(Boolean).join(": ") || fallback;
}

// An expired sign-in returns the person to the login page instead of leaving broken screens.
api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401 && !error.config?.url?.includes("/auth/login")) {
    localStorage.removeItem("campusiq-token");
    localStorage.removeItem("campusiq-user");
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export default api;
