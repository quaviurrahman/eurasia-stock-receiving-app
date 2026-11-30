import axios from "axios";

export function formatApiErrorDetail(detail) {
  if (detail == null) return "";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("eurasia_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Build a public URL for an object-storage file path stored in the DB.
export const fileUrl = (path) => (path ? `${API}/files/${path}` : "");
